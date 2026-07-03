import type { NextConfig } from "next";

// GitHub Pages serves project sites from https://<user>.github.io/<repo>/,
// so non-root repos need a basePath. GitHub Actions sets GITHUB_REPOSITORY
// to "owner/repo" at build time; a repo named "<owner>.github.io" is a user
// page served from the root instead.
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1];
const isUserPage = repoName?.endsWith(".github.io");
const basePath = process.env.GITHUB_ACTIONS && repoName && !isUserPage ? `/${repoName}` : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
};

export default nextConfig;
