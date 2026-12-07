import { skillCategories } from "@/config/portfolio";

// Maps skill names to their Simple Icons CDN slugs.
const ICON_SLUGS = {
  C: "c",
  "C++": "cplusplus",
  Python: "python",
  JavaScript: "javascript",
  TypeScript: "typescript",
  HTML: "html5",
  CSS: "css3",
  "HTML/CSS": "html5",
  React: "react",
  "Next.js": "nextdotjs",
  Tailwind: "tailwindcss",
  "Node.js": "nodedotjs",
  "Express.js": "express",
  JWT: "jsonwebtokens",
  "Socket.io": "socketdotio",
  Hono: "hono",
  Vite: "vite",
  Prisma: "prisma",
  NextAuth: "nextdotjs",
  WebSocket: "socketdotio",
  WebRTC: "webrtc",
  Supabase: "supabase",
  Appwrite: "appwrite",
  PostgreSQL: "postgresql",
  NeonDB: "neon",
  MongoDB: "mongodb",
  Redis: "redis",
  Firebase: "firebase",
  Docker: "docker",
  AWS: "amazonaws",
  Cloudflare: "cloudflare",
  Nginx: "nginx",
  "CI/CD": "githubactions",
  Git: "git",
  GitHub: "github",
  Postman: "postman",
  Vercel: "vercel",
  Cloudinary: "cloudinary",
  Render: "render",
  "VS Code": "visualstudiocode",
};

// Maps skills that do not have Simple Icons to Font Awesome icon classes.
const FONT_AWESOME_ICONS = {
  "REST APIs": "fa-plug",
  Authentication: "fa-shield-halved",
  "API Design": "fa-diagram-project",
};

// Maps skills to icons bundled in the public directory.
const LOCAL_ICONS = {
  r0: "/logos/r0-logo.png",
  "VS Code": "/logos/vscode-original.svg",
};

export default function Skills() {
  return (
    <section id="skills" className="section reveal">
      <h2 className="sectionTitle">Skills</h2>
      <div className="skillsList">
        {/* Render each category as a row and its skills as tags. */}
        {skillCategories.map((cat, i) => (
          <div key={i} className="skillRow">
            <div className="skillRowTitle">{cat.title}</div>
            <div className="skillTags">
              {cat.skills.map((skill, j) => {
                // Resolve the icon source, with local assets taking priority.
                const slug = ICON_SLUGS[skill];
                const fontAwesomeIcon = FONT_AWESOME_ICONS[skill];
                const localIcon = LOCAL_ICONS[skill];
                return (
                  <span key={j}>
                    {localIcon && (
                      <img
                        className={`skillIcon${skill === "VS Code" ? " skillIconVsCode" : ""}`}
                        src={localIcon}
                        alt=""
                        aria-hidden="true"
                      />
                    )}
                    {!localIcon && slug && (
                      <img
                        className="skillIcon"
                        src={`https://cdn.simpleicons.org/${slug}/ffffff`}
                        alt=""
                        aria-hidden="true"
                      />
                    )}
                    {fontAwesomeIcon && (
                      <i
                        className={`skillIcon skillFontAwesomeIcon fa-solid ${fontAwesomeIcon}`}
                        aria-hidden="true"
                      />
                    )}
                    {skill}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
