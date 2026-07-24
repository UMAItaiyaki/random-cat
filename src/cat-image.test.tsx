/*
 * @jest-environment jsdom
*/

import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import { CatImage } from "../app/cat-image"; // パスは実際の配置に合わせて調整してください
import { fetchImage } from "../app/fetch-image";

jest.mock("../app/env", () => ({
    CAT_API_KEY: "test-mock-api-key-999",
}));

// 依存している fetch-image モジュールをモック化（ロンドン学派スタイル）
jest.mock("../app/fetch-image");

describe("CatImage コンポーネント", () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

  // ----------------------------------------------------
  // 1. パラメータ化テスト（初期描画の検証）
  // ----------------------------------------------------
    describe("初期表示のパラメータ化テスト", () => {
        test.each([
        [
            "https://cdn2.thecatapi.com/images/cat1.jpg",
            "有効なURLが渡された場合、画像が表示されること",
            true,
        ],
        [
            "",
            "空文字のURLが渡された場合、画像が表示されないこと",
            false,
        ],
        ])("CatImage_初期表示_%s (%s)", (initialUrl, _, shouldExist) => {
        // ===== Arrange & Act =====
        render(<CatImage url={initialUrl} />);

        // ===== Assert =====
        const img = screen.queryByRole("img");
        if (shouldExist) {
            expect(img).toBeInTheDocument();
            expect(img).toHaveAttribute("src", initialUrl);
        } else {
            expect(img).not.toBeInTheDocument();
        }
        });
    });

  // ----------------------------------------------------
  // 2. ボタン操作と非同期更新のテスト
  // ----------------------------------------------------
    test("CatImage_「他のにゃんこも見る」ボタンクリック時_新しい画像URLに更新されること", async () => {
        // ===== Arrange（準備） =====
        const initialUrl = "https://cdn2.thecatapi.com/images/old-cat.jpg";
        const newUrl = "https://cdn2.thecatapi.com/images/new-cat.jpg";

        // モック関数の戻り値を設定（スタブ化）
        (fetchImage as jest.Mock).mockResolvedValue({ url: newUrl });

        render(<CatImage url={initialUrl} />);

        // 初期状態の確認
        const initialImg = screen.getByRole("img");
        expect(initialImg).toHaveAttribute("src", initialUrl);

        // ===== Act（実行） =====
        const button = screen.getByRole("button", { name: "他のにゃんこも見る" });
        fireEvent.click(button);

        // ===== Assert（検証） =====
        // 1. fetchImage が 1 回呼び出されたことを検証（モック検証）
        expect(fetchImage).toHaveBeenCalledTimes(1);

        // 2. 非同期処理完了後、<img> の src が新しい URL に変わることを検証
        await waitFor(() => {
            const updatedImg = screen.getByRole("img");
            expect(updatedImg).toHaveAttribute("src", newUrl);
        });
    });

    // ----------------------------------------------------
    // 3. ローディング中の状態検証
    // ----------------------------------------------------
    test("CatImage_ボタンクリック時_新しい画像が届くまでの間は画像が一旦非表示になること", async () => {
        // ===== Arrange（準備） =====
        // fetchImageがまだ解決しない(保留中の)Promiseを返すようにする
        let resolveFetch: (value: { url: string }) => void = () => {};
        (fetchImage as jest.Mock).mockReturnValue(
            new Promise((resolve) => {
                resolveFetch = resolve;
            }),
        );
        render(<CatImage url="https://cdn2.thecatapi.com/images/old-cat.jpg" />);

        // ===== Act（実行） =====
        fireEvent.click(screen.getByRole("button", { name: "他のにゃんこも見る" }));

        // ===== Assert（検証） =====
        // 新しい画像が届く前は、画像が一旦消えている(ロード中の状態)
        await waitFor(() => {
            expect(screen.queryByRole("img")).not.toBeInTheDocument();
        });

        // 後片付け: テストの中で保留にしていたPromiseを解決させておく
        await act(async () => {
            resolveFetch({ url: "https://cdn2.thecatapi.com/images/new-cat.jpg" });
        });
    });

    // ----------------------------------------------------
    // 4. 複数回のボタン操作の検証
    // ----------------------------------------------------
    test("CatImage_ボタンを2回連続でクリックした場合_fetchImageが2回呼び出されること", async () => {
        // ===== Arrange（準備） =====
        (fetchImage as jest.Mock).mockResolvedValue({
            url: "https://cdn2.thecatapi.com/images/new-cat.jpg",
        });
        render(<CatImage url="https://cdn2.thecatapi.com/images/old-cat.jpg" />);
        const button = screen.getByRole("button", { name: "他のにゃんこも見る" });

        // ===== Act（実行） =====
        fireEvent.click(button);
        await waitFor(() => expect(fetchImage).toHaveBeenCalledTimes(1));
        fireEvent.click(button);

        // ===== Assert（検証） =====
        await waitFor(() => expect(fetchImage).toHaveBeenCalledTimes(2));
    });
});