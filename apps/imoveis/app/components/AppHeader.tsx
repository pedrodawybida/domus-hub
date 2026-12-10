"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

export default function AppHeader() {
  const currentPathname = usePathname();
  const pathname = currentPathname.replace(/^\/imoveis(?=\/|$)/, "") || "/";
  const onFolders = pathname.startsWith("/folders");
  const isSharedPage = pathname.startsWith("/share/");

  return (
    <header className="app-header">
      <Link className="app-brand" href="/" aria-label="DOMUS Imóveis — início">
        <Image src="/imoveis/brand/domus-mark.svg" alt="Logo Domus" width={48} height={48} priority />
      </Link>
      {!isSharedPage && (
        <nav className="app-nav" aria-label="Navegação principal">
          <Link href="/" aria-current={!onFolders ? "page" : undefined}>Buscar imóveis</Link>
          <Link href="/folders" aria-current={onFolders ? "page" : undefined}>Minhas pastas</Link>
        </nav>
      )}
    </header>
  );
}
