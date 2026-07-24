describe("env (環境変数の検証ロジック)", () => {
    // 元の環境変数を退避しておき、各テストの後に必ずもとへ戻す（テスト間の影響をなくすため）
    const ORIGINAL_VALUE = process.env.CAT_API_KEY;

    afterEach(() => {
        if (ORIGINAL_VALUE === undefined) {
            delete process.env.CAT_API_KEY;
        } else {
            process.env.CAT_API_KEY = ORIGINAL_VALUE;
        }
    });

    // ----------------------------------------------------------------
    // 正常系テスト (2ケース)
    // ----------------------------------------------------------------
    test("1. env_正常系_CAT_API_KEYが設定されている場合、その値をそのままエクスポートすること", () => {
        // ===== Arrange (準備) =====
        jest.resetModules();
        process.env.CAT_API_KEY = "my-secret-key";

        // ===== Act (実行) =====
        const { CAT_API_KEY } = require("../app/env");

        // ===== Assert (検証) =====
        expect(CAT_API_KEY).toBe("my-secret-key");
    });

    test("2. env_正常系_CAT_API_KEYが空白のみの文字列の場合でも、truthyなためエラーにならないこと", () => {
        // ===== Arrange =====
        // env.ts は「truthyかどうか」しか見ていないため、内容が空白だけでも通ってしまう。
        // これは実装の仕様(境界)を明らかにするためのテスト。
        jest.resetModules();
        process.env.CAT_API_KEY = "   ";

        // ===== Act =====
        const { CAT_API_KEY } = require("../app/env");

        // ===== Assert =====
        expect(CAT_API_KEY).toBe("   ");
    });

    // ----------------------------------------------------------------
    // 異常系テスト：パラメータ化テスト (2ケース)
    // ----------------------------------------------------------------
    describe("異常系パラメータ化テスト (無効なCAT_API_KEY)", () => {
        test.each([
        { label: "未設定(undefined)", value: undefined },
        { label: "空文字", value: "" },
        ])("3. env_異常系_CAT_API_KEYが$labelの場合、エラーを投げること", ({ value }) => {
        // ===== Arrange =====
        jest.resetModules();
        if (value === undefined) {
            delete process.env.CAT_API_KEY;
        } else {
            process.env.CAT_API_KEY = value;
        }

        // ===== Act & Assert =====
        expect(() => require("../app/env")).toThrow(
            "環境変数 CAT_API_KEY が設定されていません",
        );
        });
    });

});