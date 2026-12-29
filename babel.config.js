module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // NativeWind s'appuie sur le runtime JSX de React Native.
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
  };
};
