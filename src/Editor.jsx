import { hasContent } from "./data.js";
import { CollapseIcon } from "./editor/fields.jsx";
import {
  DataSection,
  EducationSection,
  EmploymentSection,
  GetStartedSection,
  PageSection,
  PersonalSection,
  SectionOrderSection,
  SkillsSection,
  SummarySection,
} from "./editor/sections.jsx";

export default function Editor({
  resume,
  setField,
  updateList,
  addToList,
  removeFromList,
  moveInList,
  reorderList,
  sectionOrder,
  onMoveSection,
  onReorderSections,
  paper,
  onPaper,
  margin,
  onMargin,
  marginGrid,
  onToggleMarginGrid,
  scale,
  onScale,
  onLoadSample,
  onReset,
  onBackup,
  onRestoreFile,
  onToggle,
}) {
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.22em] text-[var(--ink-soft)]">Editor</h2>
        {/* Collapse lives in this header on desktop only. On mobile the
            always-visible Editor chip above the sheet is the sole toggle,
            so a second chevron here would only compete with it. */}
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse editor"
          title="Collapse editor"
          className="relative hidden editor:inline-flex items-center justify-center w-9 h-9 rounded-md text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)] cursor-pointer transition duration-200 before:absolute before:-inset-0.5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]"
        >
          <CollapseIcon direction="chevronRight" className="w-4 h-4" />
        </button>
      </div>

      {/* tabIndex makes this scroll region keyboard-reachable (F10, axe
          scrollable-region-focusable), matching the desk scroller's idiom. */}
      <div
        tabIndex={0}
        aria-label="Editor, scrollable"
        className="flex-1 min-h-0 overflow-y-auto px-5 divide-y divide-[var(--hairline)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--spot)]"
      >
        {/* First run is blank (F3), so the sample needs to be found without
            scrolling to the bottom of the panel: while the sheet holds no
            content, one plain line plus the existing one-click Load sample
            button lead the editor. It unmounts the moment content lands. */}
        {!hasContent(resume) && <GetStartedSection onLoadSample={onLoadSample} />}
        <PersonalSection resume={resume} setField={setField} />
        <SummarySection resume={resume} setField={setField} />
        <SkillsSection
          resume={resume}
          updateList={updateList}
          addToList={addToList}
          removeFromList={removeFromList}
          moveInList={moveInList}
          reorderList={reorderList}
        />
        <EmploymentSection
          resume={resume}
          updateList={updateList}
          addToList={addToList}
          removeFromList={removeFromList}
          moveInList={moveInList}
          reorderList={reorderList}
        />
        <EducationSection
          resume={resume}
          updateList={updateList}
          addToList={addToList}
          removeFromList={removeFromList}
          moveInList={moveInList}
          reorderList={reorderList}
        />
        <SectionOrderSection sectionOrder={sectionOrder} onMoveSection={onMoveSection} onReorderSections={onReorderSections} />
        <PageSection
          paper={paper}
          onPaper={onPaper}
          margin={margin}
          onMargin={onMargin}
          marginGrid={marginGrid}
          onToggleMarginGrid={onToggleMarginGrid}
          scale={scale}
          onScale={onScale}
        />
        <DataSection onLoadSample={onLoadSample} onReset={onReset} onBackup={onBackup} onRestoreFile={onRestoreFile} />
      </div>
    </div>
  );
}
