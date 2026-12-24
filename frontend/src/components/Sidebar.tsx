import { NavLink } from "react-router-dom";
import Icon, { type IconName } from "./Icon";

type Item = [to: string, label: string, icon: IconName];

const main: Item[] = [
  ["/", "Accueil", "home"],
  ["/resultat", "Analyse", "scan"],
  ["/demo", "Démonstration", "demo"],
  ["/alertes", "Alertes", "bell"],
];
const info: Item[] = [
  ["/a-propos", "À propos", "info"],
  ["/securite", "Sécurité", "shield"],
  ["/confidentialite", "Confidentialité", "lock"],
];

const links = (items: Item[]) =>
  items.map(([to, label, icon]) => (
    <NavLink key={to} to={to} end>
      <Icon name={icon} /> {label}
    </NavLink>
  ));

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="/favicon.svg" alt="" width={32} height={32} />
        <div>
          <span>Vanech Vigie</span>
          <small>POSTE DE VIGIE</small>
        </div>
      </div>
      <nav>{links(main)}</nav>
      <nav className="sidebar-bottom">
        {links(info)}
        <a href="https://github.com/Emma1411/vanech-vigie" target="_blank" rel="noreferrer">
          <Icon name="code" /> GitHub ↗
        </a>
      </nav>
    </aside>
  );
}
