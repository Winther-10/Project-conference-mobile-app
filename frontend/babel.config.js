module.exports = function(api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel', // ย้ายมาไว้ที่นี่เพื่อไม่ให้ตีกับ plugins
    ],
    plugins: [
      'react-native-reanimated/plugin', // ตัวนี้ตัวเดียวพอในส่วน plugins
    ],
  };
};
