// إعدادات التطبيق. الخرائط تعتمد على طبقات CARTO/OpenStreetMap المجانية، فما نحتاج أي مفتاح Google Maps.
const base = require('./app.json');

module.exports = ({ config }) => {
  const c = { ...(config ?? base.expo) };
  c.ios = {
    ...c.ios,
    infoPlist: {
      ...(c.ios?.infoPlist ?? {}),
      // تحقّق من وجود تطبيق Google Maps قبل فتح رابط الملاحة الخارجي
      LSApplicationQueriesSchemes: ['comgooglemaps'],
    },
  };
  // MapLibre يحتاج plugin للـ Podfile (iOS) وبناء أصلي جديد
  c.plugins = [...(c.plugins ?? []), '@maplibre/maplibre-react-native'];
  return c;
};
