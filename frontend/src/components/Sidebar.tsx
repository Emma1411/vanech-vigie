import { NavLink } from "react-router-dom";

const main = [["/", "Accueil"], ["/resultat", "Analyse"], ["/demo", "Démonstration"], ["/alertes", "Alertes"]];
const info = [["/a-propos", "À propos"], ["/securite", "Sécurité"], ["/confidentialite", "Confidentialité"]];

const links = (items: string[][]) =>
  items.map(([to, label]) => (
    <NavLink key={to} to={to} end>
      {label}
    </NavLink>
  ));

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="/favicon.svg" alt="" width={32} height={32} />
        <span>Vanech Vigie</span>
      </div>
      <nav>{links(main)}</nav>
      <nav className="sidebar-bottom">
        {links(info)}
        <a href="https://github.com/Emma1411/vanech-vigie" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </nav>
    </aside>
  );
}
