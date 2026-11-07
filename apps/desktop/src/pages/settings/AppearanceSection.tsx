import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { settings as text } from "../../i18n/zh-CN/settings";
import { useTheme } from "../../theme/useTheme";
import { Section } from "./Section";

export function AppearanceSection() {
  const theme = useTheme();
  return <Section title={text.appearance.title}>
    <div className="p-settings__appearance">
      <SegmentedControl name="appearance" label={text.appearance.label} value={theme.preference}
        items={[
          { value: "system", label: text.appearance.system },
          { value: "light", label: text.appearance.light },
          { value: "dark", label: text.appearance.dark },
        ]}
        onChange={value => theme.setPreference(value as "system" | "light" | "dark")} />
      <p className="p-settings__help">{text.appearance.hint}</p>
      {!theme.persistent && <p className="p-settings__help" role="status">{text.appearance.sessionOnly}</p>}
    </div>
  </Section>;
}
