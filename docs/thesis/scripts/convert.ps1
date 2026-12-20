# Convert DOCX/PPTX to PDF with Microsoft Office; updates TOC and fields in DOCX first.
$Files = $args
$word = $null; $ppt = $null
foreach ($f in $Files) {
  $full = (Resolve-Path $f).Path
  $pdf = [System.IO.Path]::ChangeExtension($full, '.pdf')
  if ($full -like '*.docx') {
    if (-not $word) { $word = New-Object -ComObject Word.Application; $word.Visible = $false; $word.DisplayAlerts = 0 }
    $doc = $word.Documents.Open($full, $false, $false)
    $doc.Fields.Update() | Out-Null
    # Word creates localized TOC styles on the first field update. Keep the
    # body line spacing and remove its extra five points after each entry.
    if ($doc.TablesOfContents.Count -gt 0) {
      foreach ($styleId in @(-20, -21)) {
        $doc.Styles.Item([int]$styleId).ParagraphFormat.SpaceAfter = 0
      }
    }
    foreach ($t in $doc.TablesOfContents) { $t.Update() }
    $doc.Repaginate()
    foreach ($t in $doc.TablesOfContents) { $t.Update() }
    $doc.Save()
    $doc.ExportAsFixedFormat($pdf, 17)
    $pages = $doc.ComputeStatistics(2)
    $doc.Close($false)
    Write-Output "$full -> $pdf ($pages pages)"
  } elseif ($full -like '*.pptx') {
    if (-not $ppt) { $ppt = New-Object -ComObject PowerPoint.Application }
    $pres = $ppt.Presentations.Open($full, $true, $false, $false)
    $pres.SaveAs($pdf, 32)
    $pres.Close()
    Write-Output "$full -> $pdf"
  }
}
if ($word) { $word.Quit() }
if ($ppt) { $ppt.Quit() }
