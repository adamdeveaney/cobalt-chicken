# Builds standalone Index.html from modular src/ files (zero dependencies)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$templatePath = Join-Path $root 'src\template.html'
$cssPath = Join-Path $root 'src\styles\main.css'
$jsDir = Join-Path $root 'src\js'
$outPath = Join-Path $root 'index.html'

$template = [System.IO.File]::ReadAllText($templatePath, [System.Text.Encoding]::UTF8)
$css = [System.IO.File]::ReadAllText($cssPath, [System.Text.Encoding]::UTF8)

$jsFiles = Get-ChildItem -Path $jsDir -Filter '*.js' | Sort-Object Name
$jsParts = foreach ($f in $jsFiles) {
    "// >>> SOURCE: src/js/$($f.Name)" + "`n" + [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
}
$jsBundle = $jsParts -join "`n`n"

$html = $template.Replace('/* __INLINE_CSS__ */', $css).Replace('/* __INLINE_JS__ */', $jsBundle)
[System.IO.File]::WriteAllText($outPath, $html, [System.Text.Encoding]::UTF8)

$bytes = (Get-Item $outPath).Length
Write-Output "Built Index.html cleanly from $($jsFiles.Count) JS modules + main.css ($bytes bytes)."
