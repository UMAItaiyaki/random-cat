/**
 * @jest-environment jsdom
 */

// next/server をモック化して内部の Request 依存を回避する
jest.mock("next/server", () => ({
    connection: jest.fn().mockResolvedValue(undefined),
}));

import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import Page from "../app/page";
import { fetchImage } from "../app/fetch-image";

// env のモック化
jest.mock("../app/env", () => ({
    CAT_API_KEY: "test-mock-api-key-999",
}));

// fetch-image のモック化
jest.mock("../app/fetch-image");

describe("Page コンポーネント (Server Component 統合テスト)", () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

  // ----------------------------------------------------
  // 1. AAA パターン + 古典学派スタイルの状態検証
  // ----------------------------------------------------
    test("1. Page_正常系_初期表示時にfetchImageで取得した画像とボタンが正しくレンダリングされること", async () => {
        // ===== Arrange (準備) =====
        const mockCat = { url: "https://cdn2.thecatapi.com/images/page-initial-cat.jpg" };
        (fetchImage as jest.Mock).mockResolvedValue(mockCat);

        // ===== Act (実行) =====
        const pageJSX = await Page();
        render(pageJSX);

        // ===== Assert (検証) =====
        // CatImage コンポーネント内のボタンが表示されているか
        expect(screen.getByRole("button", { name: "他のにゃんこも見る" })).toBeInTheDocument();
    
        // fetchImage で取得した初期画像が画面内に反映されているか
        const img = screen.getByRole("img");
        expect(img).toHaveAttribute("src", mockCat.url);
    });

    test("2. Page_正常系_fetchImageがサーバーサイドで1回だけ正しく実行されること", async () => {
        // ===== Arrange =====
        (fetchImage as jest.Mock).mockResolvedValue({ url: "https://cdn2.thecatapi.com/images/cat.jpg" });

        // ===== Act =====
        const pageJSX = await Page();
        render(pageJSX);

        // ===== Assert =====
        expect(fetchImage).toHaveBeenCalledTimes(1);
    });

  // ----------------------------------------------------
  // 2. 例外・異常系の振る舞い検証
  // ----------------------------------------------------
    test("3. Page_異常系_APIエラー発生時に例外が適切にキャッチまたは伝播すること", async () => {
        // ===== Arrange =====
        (fetchImage as jest.Mock).mockRejectedValue(new Error("API Error on Server"));

        // ===== Act & Assert =====
        // サーバーコンポーネント自体がエラーを投げる挙動を検証
        await expect(Page()).rejects.toThrow("API Error on Server");
    });
});