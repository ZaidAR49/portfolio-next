import { ImageResponse } from "next/og";
import { getActiveUser } from "@/lib/services/user-service";
import { SITE_URL, truncateDescription } from "@/lib/seo";

export const alt = "Zaid Alradaideh — Portfolio";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  let name = "Zaid Alradaideh";
  let jobTitle = "Software Engineer";
  let description = "Explore projects, technical skills, experience, and contact details.";

  try {
    const user = await getActiveUser();
    if (user?.name) name = user.name;
    if (user?.job_title) jobTitle = user.job_title;
    if (user?.hero_description) {
      description = truncateDescription(user.hero_description, 150);
    }
  } catch {
    // Fall back to static branding if DB is unavailable at build time
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background:
            "linear-gradient(135deg, #050a14 0%, #0b1526 55%, #0f2238 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#38bdf8",
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: 9999,
              background: "#38bdf8",
            }}
          />
          {jobTitle}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: 78,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
              color: "#ffffff",
            }}
          >
            {name}
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "#94a3b8",
              maxWidth: 920,
            }}
          >
            {description}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(56, 189, 248, 0.25)",
            paddingTop: "24px",
            fontSize: 22,
            color: "#cbd5e1",
          }}
        >
          <div>{SITE_URL.replace(/^https?:\/\//, "")}</div>
          <div style={{ color: "#38bdf8", fontWeight: 600 }}>Portfolio</div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
