package main

// Snowtify help screens. Upstream's help() in spicetify.go is left untouched
// so upstream syncs merge cleanly; Snowtify calls snowtifyHelp instead.

import (
	"log"
	"strings"

	"github.com/spicetify/cli/src/utils"
)

const tagline = "Spotify, customized. And it stays that way."

type helpRow struct{ name, desc string }

type helpSection struct {
	title string
	rows  []helpRow
}

var helpSections = []helpSection{
	{"Everyday", []helpRow{
		{"apply", "Apply your theme, extensions and custom apps"},
		{"repair", "Fix Snowtify after a Spotify update and restart it"},
		{"update", "Update Snowtify to the latest version"},
		{"restart", "Restart Spotify"},
		{"doctor", "Check that everything is in place (changes nothing)"},
	}},
	{"Customize", []helpRow{
		{"config", "Show or change settings          " + "→ -h config"},
		{"color", "Show or change theme colours     " + "→ -h color"},
		{"refresh", "Reload the theme  (-e extensions, -a apps)"},
		{"watch", "Live-reload while you edit       " + "→ -h watch"},
		{"enable-devtools", "Turn on Spotify's developer tools (Ctrl+Shift+I)"},
	}},
	{"Self-repair", []helpRow{
		{"guard", "Background helper that heals Snowtify     " + "→ -h guard"},
		{"logs", "Show the latest repair log"},
		{"spotify-updates", "block | unblock Spotify's own updates"},
	}},
	{"Backup", []helpRow{
		{"backup", "Back up and preprocess Spotify's files"},
		{"restore", "Put Spotify back to stock"},
		{"clear", "Delete the current backup"},
	}},
	{"Files", []helpRow{
		{"path", "Print Spotify / theme / extension paths  " + "→ -h path"},
		{"config-dir", "Open the config folder"},
	}},
	{"Flags", []helpRow{
		{"-n, --no-restart", "Don't restart Spotify afterwards"},
		{"-q, --quiet", "No output"},
		{"-e  -a  -s  -l", "Focus extensions / apps / theme / all"},
		{"-c, --config", "Print the config file path"},
		{"-v, --version", "Print the version"},
		{"--bypass-admin", "Run as administrator (not recommended)"},
	}},
}

var helpTopics = map[string][]helpRow{
	"watch": {
		{"watch -s", "Theme: color.ini, user.css, theme.js and assets"},
		{"watch -e", "Extensions"},
		{"watch -a", "Custom apps"},
		{"watch -l", "All of the above, reloading Spotify on every change"},
	},
	"guard": {
		{"guard status", "Is the guard running? (default)"},
		{"guard install", "Start it now and at every sign-in"},
		{"guard uninstall", "Stop it and remove the autostart"},
		{"guard run", "Run it in this terminal"},
		{"", "The guard reapplies Snowtify when Spotify updates itself,\n" +
			"puts stock Spotify back if that fails, and installs\n" +
			"Snowtify updates from inside Spotify."},
	},
	"path": {
		{"path", "Spotify executable"},
		{"path userdata", "Spotify user data"},
		{"path all", "Everything"},
		{"path -e [name|root]", "Extensions"},
		{"path -a [name|root]", "Custom apps"},
		{"path -s [part]", "Active theme: root, folder, color, css, js, assets"},
		{"path -c", "config.ini"},
	},
	"color": {
		{"color", "List every colour (needs a true-colour terminal)"},
		{"color <field> <value>", "Change colours, hex or r,g,b\ne.g. snowtify color main ff0000 button 7addf7"},
	},
	"config": {
		{"config", "List every setting"},
		{"config <field>", "Show one setting"},
		{"config <field> <value>", "Change settings; several pairs allowed\ne.g. snowtify config inject_css 0 song_page 1"},
		{"config extensions x.js", "Add to a list; x.js- removes it"},
	},
}

func snowtifyHelp(topic string) {
	if rows, ok := helpTopics[topic]; ok {
		log.Println("\n" + utils.Section(commandName+" "+topic))
		for _, r := range rows {
			if r.name == "" {
				log.Println("\n" + utils.Mist(indent(r.desc, "    ")))
				continue
			}
			log.Println(utils.Row(r.name, r.desc))
		}
		log.Println()
		if topic == "config" {
			helpConfig()
		}
		return
	}

	log.Println(utils.Banner("v"+version, tagline))
	log.Println(utils.Section("Usage"))
	log.Println("    " + commandName + utils.Mist(" [flags] <command>...") + "   commands can be chained: " + utils.Mint("backup apply"))
	for _, s := range helpSections {
		log.Println("\n" + utils.Section(s.title))
		for _, r := range s.rows {
			name, desc := r.name, r.desc
			if i := strings.Index(desc, "→"); i >= 0 {
				desc = desc[:i] + utils.Mist(desc[i:])
			}
			log.Println(utils.Row(name, desc))
		}
	}
	log.Println("\n  " + utils.Mist("Details: "+commandName+" -h <command>   ·   "+projectURL) + "\n")
}

func indent(text, prefix string) string {
	return prefix + strings.ReplaceAll(text, "\n", "\n"+prefix)
}
