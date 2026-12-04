package utils

// Snowtify look for the command line. Kept in its own file so syncing with
// upstream Spicetify never conflicts with print.go: this init only restyles
// the printers that print.go declares.

import (
	"log"
	"strings"
	"time"

	"github.com/pterm/pterm"
)

// Ice palette, shared with the Frost theme and the website.
var (
	iceColor   = pterm.NewRGB(122, 221, 247) // #7ADDF7
	frostColor = pterm.NewRGB(166, 236, 255) // #A6ECFF
	mintColor  = pterm.NewRGB(156, 232, 205) // #9CE8CD
	mistColor  = pterm.NewRGB(168, 190, 200) // #A8BEC8
)

func init() {
	restyle := func(p *pterm.PrefixPrinter, glyph string, color pterm.Color) {
		p.Prefix.Text = glyph
		p.Prefix.Style = &pterm.Style{color, pterm.Bold}
	}
	restyle(&Info, "❄", pterm.FgLightCyan)
	restyle(&Success, "✓", pterm.FgLightGreen)
	restyle(&Warning, "!", pterm.FgLightYellow)
	restyle(&Error, "✗", pterm.FgLightRed)
	restyle(&Note, "•", pterm.FgLightBlue)
	FatalPrefix.Prefix.Text = "✗ fatal"

	Spinner.Sequence = []string{"⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"}
	Spinner.Delay = 90 * time.Millisecond
	Spinner.Style = &pterm.Style{pterm.FgLightCyan}
	Spinner.MessageStyle = &pterm.Style{pterm.FgDefault}
	Spinner.TimerStyle = &pterm.Style{pterm.FgGray}
}

// Ice renders text in the main Snowtify accent.
func Ice(text string) string { return iceColor.Sprint(text) }

// Mint renders text in the secondary accent.
func Mint(text string) string { return mintColor.Sprint(text) }

// Mist renders secondary, dimmed text.
func Mist(text string) string { return mistColor.Sprint(text) }

// Gradient fades text from ice to frost, one colour step per rune.
func Gradient(text string) string {
	runes := []rune(text)
	if len(runes) < 2 {
		return iceColor.Sprint(text)
	}
	var b strings.Builder
	for i, r := range runes {
		b.WriteString(iceColor.Fade(0, float32(len(runes)-1), float32(i), frostColor).Sprint(string(r)))
	}
	return b.String()
}

// Banner is the big header for help and the bare command.
func Banner(version, tagline string) string {
	lines := []string{
		"",
		"   " + Ice("  ╲ │ ╱  "),
		"   " + Ice("──  ❄  ──") + "   " + pterm.Bold.Sprint(Gradient("S N O W T I F Y")) + "  " + Mist(version),
		"   " + Ice("  ╱ │ ╲  ") + "   " + Mist(tagline),
		"",
	}
	return strings.Join(lines, "\n")
}

// PrintHeader prints the one-line header shown before running commands.
func PrintHeader(product, version string) {
	log.Println(Ice("❄ ") + pterm.Bold.Sprint(Gradient(product)) + " " + Mist(version))
}

// Section renders a help section title.
func Section(title string) string {
	return "  " + pterm.Bold.Sprint(Ice(strings.ToUpper(title)))
}

// Row renders an aligned "name  description" help row. Extra description
// lines are indented under the first one.
func Row(name, desc string) string {
	const width = 20
	pad := width - len([]rune(name))
	if pad < 2 {
		pad = 2
	}
	parts := strings.Split(desc, "\n")
	out := "    " + Mint(name) + strings.Repeat(" ", pad) + parts[0]
	for _, p := range parts[1:] {
		out += "\n    " + strings.Repeat(" ", width) + Mist(p)
	}
	return out
}
