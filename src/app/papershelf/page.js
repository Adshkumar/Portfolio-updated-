import Link from "next/link";
import ArticleAuthorHeader from "@/components/ArticleAuthorHeader";
import ThemeNavbar from "@/components/ThemeNavbar";
import { siteConfig } from "@/config/portfolio";

export const metadata = {
  title: "Papershelf | Adarsh Kumar",
  description: "Research papers and technical readings by Adarsh Kumar.",
  alternates: { canonical: `${siteConfig.url}/papershelf` },
};

const PAPER_URL =
  "https://drive.google.com/file/d/120zrm63AxpWXNHCoY9aOo45mem_zrOcl/view?usp=sharing";

export default function PapershelfPage() {
  return (
    <div className="articlesPage page">
      <main className="articlesContainer">
        <ArticleAuthorHeader />
        <Link className="articlesBackLink" href="/#home">
          <i className="fas fa-arrow-left" aria-hidden="true"></i>
          Portfolio
        </Link>

        <header className="articlesHeader">
          <p className="articlesEyebrow">Research papers</p>
          <h1>Papershelf</h1>
          <p>
            Research papers and technical readings worth keeping close.
          </p>
        </header>

        <section className="paperShelfSection" aria-labelledby="papers-i-read">
          <h2 id="papers-i-read">Papers I Read</h2>
          <div className="paperShelfCount">1 paper</div>

          <ol className="paperShelfList">
            <li>
              <a
                className="paperShelfRow"
                href={PAPER_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="paperShelfTitle">
                  Real-time Data Infrastructure at Uber
                </span>
                <span className="paperShelfPdf">
                  PDF
                  <i
                    className="fas fa-arrow-up-right-from-square"
                    aria-hidden="true"
                  ></i>
                </span>
              </a>
            </li>
          </ol>
        </section>
      </main>
      <ThemeNavbar />
    </div>
  );
}
