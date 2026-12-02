import type { Metadata } from "next";
import Link from "next/link";
import { Bi } from "../Bi";
import { textLink } from "../styles";

export const metadata: Metadata = { title: "Tietosuoja / Privacy – Sanavisa" };

const CONTACT = "hemssir@gmail.com";

const sectionHeading = "text-xl font-semibold";
const list = "list-disc space-y-1 pl-6";

export default function PrivacyPage() {
  return (
    <main className="flex flex-1 justify-center px-4 py-12">
      <div className="flex w-full max-w-2xl flex-col gap-8">
        <p>
          <Link href="/" className={textLink}>
            ← <Bi fi="Etusivulle" en="Home" />
          </Link>
        </p>
        <h1 className="text-4xl font-bold tracking-tight">
          <Bi fi="Tietosuoja" en="Privacy" />
        </h1>

        <section lang="fi" aria-labelledby="privacy-fi" className="flex flex-col gap-3">
          <h2 id="privacy-fi" className="text-2xl font-bold">
            Suomeksi
          </h2>
          <p>
            Sanavisaa voi pelata kirjautumatta, eikä silloin mitään tallenneta palvelimelle. Selain muistaa vain
            valitsemasi väriteeman.
          </p>
          <h3 className={sectionHeading}>Mitä tallennamme, kun kirjaudut Googlella</h3>
          <ul className={list}>
            <li>Google-tilisi nimi, sähköpostiosoite ja profiilikuvan linkki</li>
            <li>kirjautumisistunto: selaimen tunniste ja IP-osoite</li>
            <li>pelatut kierrokset (suunta, taso, pisteet, aika)</li>
            <li>väärin vastatut sanat kertausta varten sekä tähdellä merkityt omat sanasi ja synonyymisi</li>
          </ul>
          <h3 className={sectionHeading}>Miksi</h3>
          <p>
            Jotta tilastosi, kertauslistasi ja omat listasi seuraavat sinua laitteelta toiselle. Tietoja ei käytetä
            mainontaan, eikä niitä myydä tai luovuteta muille.
          </p>
          <h3 className={sectionHeading}>Missä</h3>
          <p>
            Tiedot ovat Neon-tietokannassa Frankfurtissa (EU), ja sovellus toimii Vercelin palvelimilla. Kirjautuminen
            tapahtuu Googlen kautta.
          </p>
          <h3 className={sectionHeading}>Tietojen poistaminen</h3>
          <p>
            Voit poistaa kaikki tietosi milloin tahansa{" "}
            <Link href="/stats" className={textLink}>
              Tilastot-sivulla
            </Link>{" "}
            painikkeella ”Poista tietoni”. Poisto on pysyvä.
          </p>
          <h3 className={sectionHeading}>Yhteystiedot</h3>
          <p>
            Kysymykset:{" "}
            <a href={`mailto:${CONTACT}`} className={textLink}>
              {CONTACT}
            </a>
          </p>
        </section>

        <section lang="en" aria-labelledby="privacy-en" className="flex flex-col gap-3">
          <h2 id="privacy-en" className="text-2xl font-bold">
            In English
          </h2>
          <p>
            You can play Sanavisa without signing in, and then nothing is stored on the server. Your browser only
            remembers your colour scheme.
          </p>
          <h3 className={sectionHeading}>What we store when you sign in with Google</h3>
          <ul className={list}>
            <li>your Google name, email address and profile picture link</li>
            <li>your sign-in session: browser identifier and IP address</li>
            <li>the rounds you play (direction, level, score, time)</li>
            <li>words you missed, for review, and the words and synonyms you starred</li>
          </ul>
          <h3 className={sectionHeading}>Why</h3>
          <p>
            So your stats, review list and your own lists follow you across devices. The data isn&apos;t used for
            advertising, and it isn&apos;t sold or shared with anyone.
          </p>
          <h3 className={sectionHeading}>Where</h3>
          <p>
            The data is kept in a Neon database in Frankfurt (EU), and the app runs on Vercel. Sign-in goes through
            Google.
          </p>
          <h3 className={sectionHeading}>Deleting your data</h3>
          <p>
            You can delete all your data at any time with &ldquo;Delete my data&rdquo; on the{" "}
            <Link href="/stats" className={textLink}>
              Stats page
            </Link>
            . Deletion is permanent.
          </p>
          <h3 className={sectionHeading}>Contact</h3>
          <p>
            Questions:{" "}
            <a href={`mailto:${CONTACT}`} className={textLink}>
              {CONTACT}
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
