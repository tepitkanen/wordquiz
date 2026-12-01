import Link from "next/link";
import { getFinnishWordOfTheDay } from "@/lib/wordOfTheDay";
import { secondaryBtn } from "./styles";

const teaserBox = `${secondaryBtn} flex items-center justify-between gap-3 font-normal`;

/** Front-page link to /word-of-the-day showing today's word. Renders nothing on error. */
export async function WordOfTheDayTeaser() {
  let word: string;
  try {
    ({ word } = await getFinnishWordOfTheDay());
  } catch {
    return null;
  }
  return <TeaserLink word={word} />;
}

export function TeaserLink({ word }: { word: string }) {
  return (
    <Link href="/word-of-the-day" lang="fi" className={teaserBox}>
      <span>
        Päivän sana: <strong className="font-semibold">{word}</strong>
      </span>
      <span aria-hidden="true">→</span>
    </Link>
  );
}

/** Same size as the link, so nothing jumps when the word arrives. */
export function TeaserPlaceholder() {
  return <div aria-hidden="true" className={`${teaserBox} invisible`}>&nbsp;</div>;
}
