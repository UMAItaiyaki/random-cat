import { connection } from "next/server"; // 追加
import { CatImage } from "./cat-image"; // 追加
import { fetchImage } from "./fetch-image"; // 追加

export default async function Home() {
  // ビルド時にfetchImageの結果が固定されないようにする
  await connection();
  // APIから画像を取得
  const image = await fetchImage();
  // 画像のURLを渡す
  return <CatImage url={image.url} />;
  
}
