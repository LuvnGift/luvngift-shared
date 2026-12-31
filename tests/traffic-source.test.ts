import {
  analyticsConsentRequired,
  APP_TRAFFIC_SOURCE,
  createOrderSchema,
  customOrderSchema,
  gaIdsSchema,
  isWithinLastTouchWindow,
  landingEventSchema,
  parseCountryList,
  referrerHost,
  registerSchema,
  replacesLastTouch,
  trafficSourceFromLanding,
  trafficSourceLabel,
  trafficSourceSchema,
} from '../src';

const OWN = 'www.luvngift.com';
const AT = new Date('2027-01-10T12:00:00Z');
const land = (url: string, referrer?: string | null) =>
  trafficSourceFromLanding({ url, referrer, ownHost: OWN, at: AT });

describe('trafficSourceFromLanding', () => {
  it('takes the UTM tags first, lower-cased', () => {
    const t = land(
      'https://www.luvngift.com/occasions/valentines?utm_source=Instagram&utm_medium=paid&utm_campaign=Vday-UK&utm_content=reel1',
      'https://l.instagram.com/',
    );
    expect(t).toMatchObject({
      source: 'instagram',
      medium: 'paid',
      campaign: 'vday-uk',
      content: 'reel1',
      referrer: 'l.instagram.com',
      landingPath: '/occasions/valentines',
      at: AT.toISOString(),
    });
  });

  it('keeps the path but never the query string', () => {
    expect(land('https://www.luvngift.com/bundles/x?utm_source=a&email=me@x.com')?.landingPath).toBe('/bundles/x');
  });

  it.each([
    ['https://www.google.com/', 'google', 'organic'],
    ['https://www.google.co.uk/', 'google', 'organic'],
    ['https://www.bing.com/search?q=x', 'bing', 'organic'],
    ['https://l.instagram.com/', 'instagram', 'social'],
    ['https://m.facebook.com/', 'facebook', 'social'],
    ['https://lm.facebook.com/l.php', 'facebook', 'social'],
    ['https://t.co/abc', 'x', 'social'],
    ['https://chatgpt.com/', 'chatgpt', 'ai'],
    ['https://gemini.google.com/app', 'gemini', 'ai'],
    ['https://nigeriansincanada.example.org/links', 'nigeriansincanada.example.org', 'referral'],
  ])('classifies a referrer %s as %s / %s', (referrer, source, medium) => {
    expect(land('https://www.luvngift.com/', referrer)).toMatchObject({ source, medium, campaign: null });
  });

  it('a landing with no referrer and no tags is direct', () => {
    expect(land('https://www.luvngift.com/')).toMatchObject({ source: 'direct', medium: 'none', referrer: null });
  });

  it('a page reached from the site itself is not a landing', () => {
    expect(land('https://www.luvngift.com/bundles/x', 'https://www.luvngift.com/occasions')).toBeNull();
    expect(land('https://www.luvngift.com/bundles/x', 'https://luvngift.com/')).toBeNull();
    expect(land('https://staging.luvngift.com/x', 'https://staging.luvngift.com/')).toBeNull();
  });

  it('coming back from Google sign-in or Stripe is not a new visit', () => {
    expect(land('https://www.luvngift.com/auth/callback', 'https://accounts.google.com/')).toBeNull();
    expect(land('https://www.luvngift.com/checkout', 'https://hooks.stripe.com/3d_secure')).toBeNull();
    expect(land('https://www.luvngift.com/checkout', 'https://checkout.link.com/')).toBeNull();
    // ...while a Google search still is.
    expect(land('https://www.luvngift.com/', 'https://www.google.com/')?.source).toBe('google');
  });

  it('an internal link that carries UTM tags still counts', () => {
    expect(land('https://www.luvngift.com/?utm_source=newsletter', 'https://www.luvngift.com/x')?.source).toBe(
      'newsletter',
    );
  });

  it('a malformed URL is ignored', () => {
    expect(land('not a url')).toBeNull();
  });

  it('caps very long tag values', () => {
    const long = 'a'.repeat(500);
    expect(land(`https://www.luvngift.com/?utm_source=${long}`)?.source).toHaveLength(100);
  });
});

describe('last touch', () => {
  const touch = (source: string, at: string) => ({ ...APP_TRAFFIC_SOURCE, source, medium: null, at });

  it('a direct visit never replaces a real source', () => {
    expect(replacesLastTouch(touch('direct', AT.toISOString()), touch('instagram', AT.toISOString()))).toBe(false);
    expect(replacesLastTouch(touch('google', AT.toISOString()), touch('instagram', AT.toISOString()))).toBe(true);
    expect(replacesLastTouch(touch('direct', AT.toISOString()), null)).toBe(true);
  });

  it('credits an order only within the window', () => {
    const now = new Date('2027-02-01T00:00:00Z');
    expect(isWithinLastTouchWindow(touch('ig', '2027-01-10T00:00:00Z'), now)).toBe(true);
    expect(isWithinLastTouchWindow(touch('ig', '2026-12-01T00:00:00Z'), now)).toBe(false);
    expect(isWithinLastTouchWindow(touch('ig', 'garbage'), now)).toBe(false);
    expect(isWithinLastTouchWindow(null, now)).toBe(false);
  });
});

describe('analyticsConsentRequired', () => {
  const defaultOn = ['US', 'CA'];

  it('needs a yes outside the default-on countries', () => {
    expect(analyticsConsentRequired('GB', null, defaultOn)).toBe(true);
    expect(analyticsConsentRequired('DE', null, defaultOn)).toBe(true);
    expect(analyticsConsentRequired('NG', null, defaultOn)).toBe(true);
  });

  it('runs by default in the listed countries', () => {
    expect(analyticsConsentRequired('US', 'TX', defaultOn)).toBe(false);
    expect(analyticsConsentRequired('ca', 'on', defaultOn)).toBe(false);
  });

  it('always needs a yes in Quebec and for an unknown country', () => {
    expect(analyticsConsentRequired('CA', 'QC', defaultOn)).toBe(true);
    expect(analyticsConsentRequired(null, null, defaultOn)).toBe(true);
    expect(analyticsConsentRequired('', null, defaultOn)).toBe(true);
  });

  it('with no countries configured, everyone is asked first', () => {
    expect(analyticsConsentRequired('US', null, [])).toBe(true);
  });

  it('parses the setting and drops anything that is not a country code', () => {
    expect(parseCountryList(' us, CA ,usa,,1x')).toEqual(['US', 'CA']);
    expect(parseCountryList(undefined)).toEqual([]);
  });
});

describe('schemas', () => {
  const source = land('https://www.luvngift.com/?utm_source=instagram&utm_medium=bio', 'https://l.instagram.com/')!;

  it('a landing source passes the request schema', () => {
    expect(trafficSourceSchema.parse(source)).toEqual(source);
    expect(trafficSourceSchema.parse(APP_TRAFFIC_SOURCE)).toEqual(APP_TRAFFIC_SOURCE);
  });

  it('refuses a landing path that is a full URL', () => {
    expect(trafficSourceSchema.safeParse({ ...source, landingPath: 'https://evil.example/' }).success).toBe(false);
  });

  it('accepts only GA-shaped ids', () => {
    expect(gaIdsSchema.safeParse({ clientId: '1234567890.1700000000', sessionId: '1700000000' }).success).toBe(true);
    expect(gaIdsSchema.safeParse({ clientId: 'GA1.1.123.456' }).success).toBe(false);
  });

  it('sign-ups and orders keep the source after validation', () => {
    const reg = registerSchema.parse({
      firstName: 'Ada',
      lastName: 'Obi',
      email: 'ada@example.com',
      password: 'Sup3r$ecret!',
      trafficSource: source,
    });
    expect(reg.trafficSource).toEqual(source);
    const custom = customOrderSchema.parse({
      occasionType: 'Birthday',
      giftType: 'PHYSICAL',
      description: 'A cake and flowers please',
      recipientName: 'Mama Obi',
      recipientPhone: '+2348012345678',
      deliveryCity: 'Lagos',
      deliveryState: 'Lagos',
      trafficSource: source,
      ga: { clientId: '1.2' },
    });
    expect(custom.trafficSource?.source).toBe('instagram');
    expect(custom.ga?.clientId).toBe('1.2');
    expect(createOrderSchema.safeParse({ trafficSource: source }).success).toBe(false); // still needs a bundle
  });

  it('a landing event needs a path and a known device type', () => {
    expect(landingEventSchema.safeParse({ source: 'direct', landingPath: '/', device: 'desktop' }).success).toBe(true);
    expect(landingEventSchema.safeParse({ source: 'direct', landingPath: '/', device: 'fridge' }).success).toBe(false);
  });
});

describe('labels', () => {
  it('names a source with its medium', () => {
    expect(trafficSourceLabel({ source: 'google', medium: 'organic' })).toBe('google / organic');
    expect(trafficSourceLabel({ source: 'direct', medium: 'none' })).toBe('direct');
    expect(referrerHost('nonsense')).toBeNull();
  });
});
