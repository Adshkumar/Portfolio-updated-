import { siteConfig } from "@/config/portfolio";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <p>
        © {currentYear} {siteConfig.name}
      </p>
      {siteConfig.supportLink && (
        <a
          className="footerSupportLink"
          href={siteConfig.supportLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          <i className="fas fa-mug-hot" aria-hidden="true"></i>
          Buy me a coffee
        </a>
      )}
      <a className="footerRssLink" href="/rss.xml">
        <i className="fas fa-rss" aria-hidden="true"></i>
        RSS Feed
      </a>
    </footer>
  );
}
