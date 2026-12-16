// يدمج app.json مع مفاتيح Google Maps من متغيرات البيئة (EAS Secrets أو CI) بدون كتابة أي مفتاح داخل الكود.
const base = require('./app.json');

module.exports = ({ config }) => {
  const c = { ...(config ?? base.expo) };
  const iosKey = process.env.GOOGLE_MAPS_API_KEY_IOS || process.env.GOOGLE_MAPS_API_KEY || '';
  const androidKey = process.env.GOOGLE_MAPS_API_KEY_ANDROID || process.env.GOOGLE_MAPS_API_KEY || '';

  c.ios = {
    ...c.ios,
    config: { ...(c.ios?.config ?? {}), googleMapsApiKey: iosKey },
    infoPlist: {
      ...(c.ios?.infoPlist ?? {}),
      // تحقّق من وجود تطبيق Google Maps قبل فتحه
      LSApplicationQueriesSchemes: ['comgooglemaps'],
    },
  };
  c.android = {
    ...c.android,
    config: { ...(c.android?.config ?? {}), googleMaps: { apiKey: androidKey } },
  };
  c.plugins = [
    ...(c.plugins ?? []),
    ['react-native-maps', { iosGoogleMapsApiKey: iosKey, androidGoogleMapsApiKey: androidKey }],
  ];
  return c;
};
