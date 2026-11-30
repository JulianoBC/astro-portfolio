interface SocialLinks {
  github: string;
  linkedin: string;
}

interface NavigationLink {
  key: string;
  label: string;
  path: string;
}

interface SupportedLanguage {
  code: string;
  label: string;
}

interface SiteConfig {
  title: string;
  description: string;
  url: string;
  contactEmail: string;
  profileImage: "/perfilfacebook-opt.jpg",
  ogImage: string;
  socialLinks: SocialLinks;
  navigationLinks: NavigationLink[];
  supportedLanguages: SupportedLanguage[];
}

export const siteConfig: SiteConfig = {
  title: "Juliano BC",
  url: "https://julianobc.vercel.app",
  contactEmail: "jubcap@gmail.com",
  description: "Desenvolvedor FullStack focado em construir sistemas escaláveis, resilientes e de alta performance. Uno evolução técnica contínua e pragmatismo para transformar desafios complexos em soluções eficientes.",
  profileImage: "/perfilfacebook-opt.jpg",
  ogImage: "/og.png",
  socialLinks: {
    github: "https://github.com/JulianoBC",
    linkedin: "https://www.linkedin.com/in/juliano-beig-capretz/",
  },
  navigationLinks: [
    { key: "home", label: "Home", path: "/" },
    { key: "blog", label: "Blog", path: "/blog" },
    { key: "cases", label: "Cases", path: "/cases" },
    { key: "about", label: "Sobre", path: "/#about" },
    { key: "contact", label: "Contato", path: "/contact" }
  ],
  supportedLanguages: [
    { code: "en", label: "English" },
    { code: "pt-BR", label: "Português" }
  ]
};
