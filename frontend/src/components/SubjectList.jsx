const SubjectList = ({
  s,
  classes,
  b,
  cellInput,
  updateSubject,
  toggleClass,
  removeSubject,
  Tick,
  Icon,
}) => {
  return (
    <tr key={s.id} className="group transition-colors hover:bg-[#f4faf8]">
      <th
        scope="row"
        className={`sticky left-0 z-10 min-w-60 border-r border-light-outline bg-light-surface px-3 py-2 text-left font-normal transition-colors group-hover:bg-[#f4faf8] ${b}`}
      >
        <input
          type="text"
          aria-label="Subject name"
          placeholder="Subject name"
          className={cellInput}
          value={s.name}
          onChange={(e) => updateSubject(s.id, { name: e.target.value })}
        />
      </th>

      {classes.map((c) => (
        <td key={c.id} className={`px-2.5 py-2 text-center ${b}`}>
          <Tick
            label={`${s.name || "Subject"} for ${c.name || "class"}`}
            checked={s.cls.includes(c.id)}
            onChange={(on) => toggleClass(s.id, c.id, on)}
          />
        </td>
      ))}

      <td className={`px-2.5 py-2 text-center ${b}`}>
        <Tick
          label="Same time"
          checked={s.tog}
          disabled={s.cls.length < 2}
          onChange={(on) => updateSubject(s.id, { tog: on })}
        />
      </td>
      <td className={`px-2.5 py-2 text-center ${b}`}>
        <Tick
          label="Early"
          checked={s.core}
          onChange={(on) => updateSubject(s.id, { core: on })}
        />
      </td>
      <td className={`px-2.5 py-2 text-center ${b}`}>
        <Tick
          label="Heavy"
          tone="warning"
          checked={s.heavy}
          onChange={(on) => updateSubject(s.id, { heavy: on })}
        />
      </td>
      <td className={`px-2.5 py-2 text-center ${b}`}>
        <button
          type="button"
          aria-label={`Remove ${s.name || "subject"}`}
          onClick={() => removeSubject(s.id)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-light-on-surface-variant transition hover:bg-light-error-container hover:text-light-error focus:outline-none focus-visible:ring-4 focus-visible:ring-light-error/20"
        >
          <Icon name="x" className="h-4 w-4" />
        </button>
      </td>
    </tr>
  );
};

export default SubjectList;
