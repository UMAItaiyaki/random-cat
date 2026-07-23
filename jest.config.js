const { createDefaultPreset } = require("ts-jest");

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
module.exports = {
  testEnvironment: "node",
  transform: {
    ...tsJestTransformCfg,
  },

  moduleNameMapper: {
    // CSS ファイルを自作したモックファイルに読み替えさせる
    '\\.(css|less|sass|scss)$': '<rootDir>/__mocks__/styleMock.js',

    // エイリアス設定がある場合は併記（例: @/ を app/ にマッピング）
    '^@/(.*)$': '<rootDir>/app/$1',
  },
};