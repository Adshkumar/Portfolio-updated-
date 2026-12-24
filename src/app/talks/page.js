import Image from "next/image";
import Link from "next/link";
import ArticleAuthorHeader from "@/components/ArticleAuthorHeader";
import ScrollRevealObserver from "@/components/ScrollRevealObserver";
import ThemeNavbar from "@/components/ThemeNavbar";
import { contactInfo, siteConfig } from "@/config/portfolio";

const description =
  "Adarsh Kumar shares ideas on software engineering, AI, and building useful products, with talks and presentations to come.";

export const metadata = {
  title: "Talks",
  description,
  alternates: { canonical: `${siteConfig.url}/talks` },
  openGraph: {
    title: "Talks | Adarsh Kumar",
    description,
    url: `${siteConfig.url}/talks`,
    type: "website",
  },
};

export default function TalksPage() {
  return (
    <div className="page talksPage">
      <main className="talksContainer">
        <ScrollRevealObserver />
        <ArticleAuthorHeader />
        <Link className="articlesBackLink talksBackLink" href="/#home">
          <i className="fas fa-arrow-left" aria-hidden="true"></i>
          Portfolio
        </Link>

        <section className="talksContent" aria-labelledby="talks-title">
          <div className="talksCopy">
            <header className="articlesHeader talksHeader reveal">
              <p className="articlesEyebrow">Software · AI · Building products</p>
              <h1 id="talks-title">Talks &amp; Conversations</h1>
              <p>
                I enjoy learning by building software and exploring how
                engineering, AI, and product ideas fit together. I&apos;m
                especially interested in making complex ideas easier to
                understand and sharing lessons from the things I build.
              </p>
            </header>

            <ul className="talksTopics reveal" aria-label="Topics I am interested in">
              <li>Software engineering</li>
              <li>AI-powered tools</li>
              <li>Building useful products</li>
            </ul>

            <a className="talksContact reveal" href={`mailto:${contactInfo.email}`}>
              <i className="far fa-envelope" aria-hidden="true"></i>
              <span>
                Want to discuss a future talk or an idea? Email me at{" "}
                <strong>{contactInfo.email}</strong>
              </span>
            </a>
          </div>

          <figure className="talksPortrait reveal">
            <div className="talksPortraitImage">
              <Image
                src="/adarsh-profile.png"
                alt="Adarsh Kumar outdoors on campus"
                fill
                priority
                sizes="(max-width: 760px) 100vw, 48vw"
                style={{ objectFit: "cover", objectPosition: "center 38%" }}
              />
            </div>
            <figcaption>
              <span>{siteConfig.name}</span>
              <span>Software engineer &amp; founder</span>
            </figcaption>
          </figure>
        </section>
      </main>
      <ThemeNavbar />
    </div>
  );
}
