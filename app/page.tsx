import Link from "next/link";
import { BrandHeader } from "@/components/brand-header";

const links = [
  {
    href: "/cadastro",
    title: "Cadastro na entrada",
    desc: "Tablets — CPF, nome, setor, empresa/filial e telefone",
    accent: "bg-marquise-orange",
  },
  {
    href: "/telao",
    title: "Telão",
    desc: "Tela cheia com contagem regressiva e ganhador",
    accent: "bg-marquise-gold",
  },
  {
    href: "/admin",
    title: "Administração",
    desc: "Prêmios, lista de participantes e iniciar sorteios",
    accent: "bg-white/20",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col gap-6 p-4 sm:p-8">
      <BrandHeader showCapa />
      <p className="text-center text-sm text-white/70">
        Use o mesmo endereço de rede (IP do notebook servidor) nos tablets e no projetor.
      </p>
      <ul className="flex flex-col gap-3">
        {links.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="block rounded-2xl border border-white/10 bg-marquise-panel p-5 transition hover:border-marquise-gold/40"
            >
              <span
                className={`mb-3 inline-block h-1 w-12 rounded-full ${item.accent}`}
                aria-hidden
              />
              <h2 className="text-lg font-semibold text-white">{item.title}</h2>
              <p className="mt-1 text-sm text-white/65">{item.desc}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}