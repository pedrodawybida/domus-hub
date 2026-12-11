"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Plus, RotateCcw, Trash2 } from "lucide-react";
import { DomusLogo } from "@/components/DomusLogo";
import styles from "./proposal.module.css";

type Proposal = {
  client: string;
  date: string;
  consultant: string;
  title: string;
  credit: string;
  installment: string;
  nextSteps: string;
  conditions: string;
  objective: string;
  approvalStatus: string;
};
type ExtraSection = { title: string; body: string };

const initial: Proposal = {
  client: "", date: "", consultant: "", title: "Proposta de adesão ao grupo",
  credit: "", installment: "", nextSteps: "", conditions: "", objective: "",
  approvalStatus: "Aprovada",
};

export default function ProposalEditor() {
  const [data, setData] = useState(initial);
  const [saved, setSaved] = useState(false);
  const [sections, setSections] = useState<ExtraSection[]>([]);

  useEffect(() => {
    const today = new Date().toLocaleDateString("pt-BR");
    const setDefaultDate = () => setData(current => ({ ...current, date: current.date || today }));
    const params = new URLSearchParams(window.location.search);
    const draftKey = params.get("rascunho");
    if (!draftKey) {
      setDefaultDate();
      return;
    }
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) {
        setDefaultDate();
        return;
      }
      const draft = JSON.parse(raw) as { data: Proposal; sections: ExtraSection[] };
      if (draft.data) setData({ ...initial, ...draft.data, date: draft.data.date || today });
      else setDefaultDate();
      if (draft.sections) setSections(draft.sections);
    } catch { setDefaultDate(); /* Rascunho inválido: permanece no formulário em branco. */ }
  }, []);

  function update<K extends keyof Proposal>(key: K, value: Proposal[K]) {
    setData(current => ({ ...current, [key]: value }));
    setSaved(false);
  }

  function exportPdf() {
    window.print();
  }

  function reset() {
    if (window.confirm("Limpar esta análise e começar novamente?")) {
      setData({ ...initial, client: "", date: new Date().toLocaleDateString("pt-BR") });
      setSections([]);
      setSaved(false);
    }
  }

  function saveDraft() {
    const key = `domus-proposal-${data.client.trim().toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-") || "rascunho"}`;
    localStorage.setItem(key, JSON.stringify({ data, sections }));
    setSaved(true);
  }

  function loadDraft() {
    const raw = localStorage.getItem(`domus-proposal-${data.client.trim().toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-") || "rascunho"}`);
    if (!raw) {
      window.alert("Não encontramos um rascunho com esse nome de cliente neste navegador.");
      return;
    }
    try {
      const draft = JSON.parse(raw) as { data: Proposal; sections: ExtraSection[] };
      setData(draft.data);
      setSections(draft.sections || []);
      setSaved(true);
    } catch {
      window.alert("Este rascunho está inválido e não pôde ser aberto.");
    }
  }

  function addSection() {
    setSections(items => [...items, { title: "Nova seção", body: "" }]);
  }

  const field = (label: string, key: keyof Proposal, multiline = false, placeholder = "Escreva aqui…") => (
    <label className={styles.field}>{label}
      {multiline
        ? <textarea rows={4} value={data[key]} onChange={e => update(key, e.target.value)} placeholder={placeholder} />
        : <input value={data[key]} onChange={e => update(key, e.target.value)} placeholder={placeholder} />}
    </label>
  );

  return (
    <div className={styles.workspace}>
      <header className={styles.topbar}>
        <Link href="/apresentacoes" className={styles.back}><ArrowLeft size={17} /> Central de apresentações</Link>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={reset}><RotateCcw size={16} /> Nova análise</button>
          <button type="button" className={styles.secondary} onClick={loadDraft}>Abrir rascunho</button>
          <button type="button" className={styles.secondary} onClick={saveDraft}>{saved ? "Rascunho salvo" : "Salvar rascunho"}</button>
          <button type="button" className={styles.primary} onClick={exportPdf}><Download size={16} /> Exportar PDF</button>
        </div>
      </header>
      <main className={styles.layout}>
        <aside className={styles.editor}>
          <p className={styles.eyebrow}>DOCUMENTO EDITÁVEL</p>
          <h1>Comunicado de aprovação</h1>
          <p className={styles.help}>Preencha os dados confirmados da proposta. Na impressão, escolha “Salvar como PDF”.</p>
          <div className={styles.formGrid}>
            {field("Nome do cliente", "client")}{field("Data de emissão", "date")}
            {field("Consultor(a) responsável", "consultant")}{field("Título", "title")}
            <div className={styles.subheading}>Dados da adesão</div>
            {field("Valor do crédito", "credit")}{field("Valor da parcela", "installment")}
            {field("Próximas etapas", "nextSteps", true)}{field("Condições e observações", "conditions", true)}
            {field("Finalidade informada", "objective", true)}
          </div>
          <div className={styles.sectionHeader}><strong>Seções adicionais</strong><button type="button" onClick={addSection}><Plus size={15} /> Adicionar seção</button></div>
          {sections.map((section, index) => <div className={styles.extra} key={index}><input aria-label="Título da seção" value={section.title} onChange={e => setSections(items => items.map((item, i) => i === index ? { ...item, title: e.target.value } : item))} /><textarea aria-label="Conteúdo da seção" rows={3} placeholder="Conteúdo da seção…" value={section.body} onChange={e => setSections(items => items.map((item, i) => i === index ? { ...item, body: e.target.value } : item))} /><button type="button" aria-label="Remover seção" onClick={() => setSections(items => items.filter((_, i) => i !== index))}><Trash2 size={15} /></button></div>)}
        </aside>
        <section className={styles.previewArea} aria-label="Prévia para impressão">
          <article className={styles.paper}>
            <header className={styles.paperHeader}><DomusLogo variant="navy" className={styles.logo} /><div><span>DOMUS • NEGÓCIOS IMOBILIÁRIOS</span><h2>{data.title || "Proposta de adesão ao grupo"}</h2></div></header>
            <div className={styles.documentType}>{data.title || "COMUNICADO FORMAL"}</div>
            <div className={styles.clientBand}><div><small>À SRA.</small><strong>{data.client || "Nome da cliente"}</strong></div><div><small>DATA</small><strong>{data.date || "—"}</strong></div></div>
            <div className={styles.formalOpening}>Prezada Sra. {data.client || "[nome da cliente]"},</div>
            <p className={styles.formalText}>Informamos que sua proposta de adesão ao grupo foi <strong>{data.approvalStatus || "APROVADA"}</strong>, conforme os dados e as condições apresentados neste documento.</p>
            <div className={styles.approvalMessage}><span>{data.approvalStatus || "APROVADA"}</span><small>PROPOSTA DE ADESÃO</small></div>
            <section className={styles.dataSection}><h3>Valores da proposta</h3><div className={styles.dataGrid}>
              <div><small>VALOR DO CRÉDITO</small><strong>{data.credit || "—"}</strong></div><div><small>VALOR DA PARCELA</small><strong>{data.installment || "—"}</strong></div>
            </div></section>
            {data.objective && <section className={styles.paperSection}><h3>Finalidade informada</h3><p>{data.objective}</p></section>}
            {data.conditions && <section className={styles.paperSection}><h3>Condições e observações</h3><p>{data.conditions}</p></section>}
            {data.nextSteps && <section className={styles.paperSection}><h3>Próximas etapas</h3><p>{data.nextSteps}</p></section>}
            {sections.map((section, index) => <section className={styles.paperSection} key={index}><h3>{section.title}</h3><p>{section.body}</p></section>)}
            <p className={styles.formalText}>Este comunicado registra a aprovação da proposta nas condições acima descritas. A formalização da adesão e a participação no grupo ficam sujeitas à assinatura dos documentos contratuais e ao cumprimento das condições aplicáveis.</p>
            <div className={styles.signatureBlock}><span>Atenciosamente,</span><strong>{data.consultant || "Equipe Domus"}</strong><span>DOMUS • Negócios Imobiliários</span></div>
            <footer className={styles.paperFooter}><span>Documento emitido em {data.date || "—"}</span><span>DOMUS</span></footer>
          </article>
        </section>
      </main>
    </div>
  );
}
