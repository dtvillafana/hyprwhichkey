import { App } from "astal/gtk3";
import style from "./style.scss";
import WhichKey from "./WhichKey";
import { Variable } from "astal";
import AstalHyprland from "gi://AstalHyprland";

const hyprland = AstalHyprland.get_default();
const SUPER = 1 << 6;
let toggleBaseLayer = () => {};
let heldBaseLayer = (_show: boolean) => {};

const binds_arr = Variable<AstalHyprland.Bind[][]>([]);

App.start({
	instanceName: "hyprwhichkey",
	css: style,
	main() {
		let wk = WhichKey({ binds: binds_arr() });
		let held = false;

		hyprland.connect("submap", (_, submap) => {
			held = false;
			console.log(`"${submap}"`);
			if (!submap) return wk.set_visible(false);

			setBinds(submap, 4);
			wk.set_visible(true);
		});

		toggleBaseLayer = () => {
			held = false;
			console.log("base");
			if (wk.visible) return wk.set_visible(false);
			setBinds("", 3);
			wk.set_visible(true);
		};
		// A hold must never take ownership of a manual overlay or submap.
		heldBaseLayer = show => {
			if (show) {
				if (wk.visible) return;
				setBinds("", 3);
				held = true;
				wk.set_visible(true);
			} else if (held) {
				held = false;
				wk.set_visible(false);
			}
		};
		hyprland.connect("event", (_, event, data) => {
			if (event !== "custom") return;
			if (data === "hyprwhichkey:show-held") heldBaseLayer(true);
			else if (data === "hyprwhichkey:hide-held") heldBaseLayer(false);
			else if (held) {
				const match = /^hyprwhichkey:mods:(\d+)$/.exec(data);
				if (!match) return;
				const mods = Number(match[1]);
				setBinds("", 3, mods ? SUPER | mods : undefined);
			}
		});
	},
	requestHandler(request, res) {
		if (request === "show-held") heldBaseLayer(true);
		else if (request === "hide-held") heldBaseLayer(false);
		else toggleBaseLayer();
		res("ok");
	},
});

// I am adding these here because i don't want them to be shown as 20 separate keybinds in which key
const extra = [
	{
		key: "[1-9,0]",
		modmask: SUPER,
		submap: "",
		has_description: true,
		description: "Switch to workspace [1-10]",
	},
	{
		key: "[1-9,0]",
		modmask: SUPER | 1,
		submap: "",
		has_description: true,
		description: "Move to workspace [1-10]",
	},
] as AstalHyprland.Bind[];

function setBinds(submap: string, columns: number, modmask?: number) {
	let binds = hyprland.get_binds();
	binds.unshift(...extra);
	binds = binds
		.filter(bind => bind.submap === submap && bind.has_description)
		.filter(bind => modmask === undefined || bind.modmask === modmask)
		.sort(bind => +(bind.dispatcher === "submap") - 0.5); // make non-submap dispatcher appear first
	const rows = Math.max(Math.ceil(binds.length / columns), 4);

	let r: AstalHyprland.Bind[][] = [];
	for (let i = 0; i < columns; i++) r.push(binds.splice(0, rows));
	binds_arr.set(r);
}
