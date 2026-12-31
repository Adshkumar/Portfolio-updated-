import Link from "next/link";
import ArticleAuthorHeader from "@/components/ArticleAuthorHeader";
import ThemeNavbar from "@/components/ThemeNavbar";
import { siteConfig } from "@/config/portfolio";

export const metadata = {
  title: "Papershelf | Adarsh Kumar",
  description: "Research papers and technical readings by Adarsh Kumar.",
  alternates: { canonical: `${siteConfig.url}/papershelf` },
};

const PAPERS = [
  {
    title: "DeepSeek-V3 Technical Report",
    url: "https://arxiv.org/pdf/2412.19437",
  },
  {
    title: "DeepSeek LLM: Scaling Open-Source Language Models with Longtermism",
    url: "https://arxiv.org/pdf/2401.02954",
  },
  {
    title: "Real-time Data Infrastructure at Uber",
    url: "https://drive.google.com/file/d/120zrm63AxpWXNHCoY9aOo45mem_zrOcl/view?usp=sharing",
  },
  {
    title: "Transformers and Pretraining of LLMs",
    url: "https://web.stanford.edu/~jurafsky/slp3/7.pdf",
  },
];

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
          <div className="paperShelfCount">
            {PAPERS.length} {PAPERS.length === 1 ? "paper" : "papers"}
          </div>

          <ol className="paperShelfList">
            {PAPERS.map((paper) => (
              <li key={paper.url}>
                <a
                  className="paperShelfRow"
                  href={paper.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="paperShelfTitle">{paper.title}</span>
                  <span className="paperShelfPdf">
                    PDF
                    <i
                      className="fas fa-arrow-up-right-from-square"
                      aria-hidden="true"
                    ></i>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <ThemeNavbar />
    </div>
  );
}
