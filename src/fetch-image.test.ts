import { fetchImage } from "../app/fetch-image";

// 1. 環境変数のモック化（テスト用の固定キーを使用）
jest.mock("../app/env", () => ({
    CAT_API_KEY: "test-mock-api-key-999",
}));

// 2. global の fetch を Jest のモック関数に置き換え
global.fetch = jest.fn();

describe("fetchImage (API通信ロジック)", () => {
    afterEach(() => {
        // 各テスト後にモックの呼び出し履歴をクリアしてテスト間干渉を防止（保守性の向上）
        jest.clearAllMocks();
    });

    // ----------------------------------------------------------------
    // 正常系テスト (3ケース)
    // ----------------------------------------------------------------
    test("1. fetchImage_正常系_API通信成功時に0番目の画像オブジェクトを返すこと", async () => {
        // ===== Arrange (準備) =====
        const mockApiResponse = [
        { url: "https://cdn2.thecatapi.com/images/cat-first.jpg" },
        { url: "https://cdn2.thecatapi.com/images/cat-second.jpg" },
        ];

        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            json: jest.fn().mockResolvedValue(mockApiResponse),
        });

        // ===== Act (実行) =====
        const result = await fetchImage();

        // ===== Assert (検証) =====
        expect(result).toEqual({ url: "https://cdn2.thecatapi.com/images/cat-first.jpg" });
    });

    test("2. fetchImage_正常系_リクエストヘッダーにCAT_API_KEYが正しく設定されていること", async () => {
        // ===== Arrange =====
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            json: jest.fn().mockResolvedValue([{ url: "https://cdn2.thecatapi.com/images/cat.jpg" }]),
        });

        // ===== Act =====
        await fetchImage();

        // ===== Assert =====
        expect(global.fetch).toHaveBeenCalledWith(
        "https://api.thecatapi.com/v1/images/search",
        {
            headers: { "x-api-key": "test-mock-api-key-999" },
        }
        );
    });

    test("3. fetchImage_正常系_APIが1回だけ呼び出されていること", async () => {
        // ===== Arrange =====
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            json: jest.fn().mockResolvedValue([{ url: "https://cdn2.thecatapi.com/images/cat.jpg" }]),
        });

        // ===== Act =====
        await fetchImage();

        // ===== Assert =====
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    // ----------------------------------------------------------------
    // 異常系テスト：パラメータ化テスト (3ケース)
    // ----------------------------------------------------------------
    describe("異常系パラメータ化テスト (HTTPステータスエラー)", () => {
        test.each([
        [403, "認証エラー (403)"],
        [404, "リソース未検出 (404)"],
        [500, "サーバーエラー (500)"],
        ])("fetchImage_異常系_ステータスコード %i [%s] の場合に例外ハンドリングされること", async (status) => {
        // ===== Arrange =====
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: false,
            status: status,
            json: jest.fn(),
        });

        // ===== Act & Assert =====
        // fetchImage 内の await res.json() 等でエラーが発生するか検証
        await expect(fetchImage()).rejects.toThrow(`画像の取得に失敗しました（status: ${status}）`);
        });
    });

    // ----------------------------------------------------------------
    // 異常系テスト：ネットワーク障害 (1ケース)
    // ----------------------------------------------------------------
    test("7. fetchImage_異常系_res.okがfalseの場合、res.json()は呼び出されないこと", async () => {
        // ===== Arrange =====
        const mockJson = jest.fn();
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: false,
            status: 500,
            json: mockJson,
        });

        // ===== Act =====
        await expect(fetchImage()).rejects.toThrow();

        // ===== Assert  =====
        // エラーチェックの後で処理を打ち切っている(早期リターンしている)ことの確認
        expect(mockJson).not.toHaveBeenCalled();
    });

    // ----------------------------------------------------------------
    // 異常系テスト：ネットワーク障害 (1ケース)
    // ----------------------------------------------------------------
    test("8. fetchImage_異常系_ネットワーク未接続(fetch自体がreject)の場合にエラーが伝播すること", async () => {
        // ===== Arrange =====
        (global.fetch as jest.Mock).mockRejectedValue(new Error("Failed to fetch"));

        // ===== Act & Assert =====
        await expect(fetchImage()).rejects.toThrow("Failed to fetch");
    });
});