param([string]$OutputFile = "output/factory-walkthrough.avi")
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$data = Get-Content "docs/demo-data.json" -Raw | ConvertFrom-Json
$chapters = @(
    @{title="Factory operations"; sub="A simulated production floor with three connected machines."; scene="normal"; step=-1},
    @{title="Normal operation"; sub="All readings are within the example operating limits."; scene="normal"; step=0},
    @{title="Inject an overheating event"; sub="The simulator raises the hydraulic press to 98 degrees C."; scene="heat"; step=-1},
    @{title="1. Monitoring"; sub="The monitoring agent flags readings above 80 degrees C."; scene="heat"; step=0},
    @{title="2. Predictive intelligence"; sub="The risk is matched to cooling guidance in the knowledge base."; scene="heat"; step=1},
    @{title="3. Decision-making"; sub="The business rule selects a cooling system inspection."; scene="heat"; step=2},
    @{title="4. Orchestration"; sub="The recommendation is published for the operator."; scene="heat"; step=3},
    @{title="Critical overheating"; sub="At 119 degrees C the system requests a controlled stop."; scene="critical"; step=0},
    @{title="Human approval"; sub="The stop remains on hold until an operator approves or rejects it."; scene="critical"; step=3},
    @{title="Simulated response"; sub="Approval changes the machine mode to stopped. Physical equipment is untouched."; scene="critical"; step=3},
    @{title="OpenUSD digital twin"; sub="Export the scene to a USD-capable viewer. Machine attributes carry the state."; scene="heat"; step=-1},
    @{title="NVIDIA NIM integration"; sub="An optional NIM endpoint can summarize findings. It cannot authorize actions."; scene="heat"; step=-1},
    @{title="Prototype complete"; sub="Run npm start to explore scenarios, agent traces, approvals and USD export."; scene="normal"; step=-1}
)
$width=960; $height=540; $fps=2; $seconds=10; $frames=$chapters.Count*$seconds*$fps
function Color([string]$hex) { [System.Drawing.ColorTranslator]::FromHtml($hex) }
function Paint($g, $hex) { [System.Drawing.SolidBrush]::new((Color $hex)) }
function Rect($g, $hex, $x, $y, $w, $h) {
    $b=Paint $g $hex
    try { $g.FillRectangle($b,[int]$x,[int]$y,[int]$w,[int]$h) } finally { $b.Dispose() }
}
function Label($g, $text, $size, $hex, $x, $y, $bold=$false) {
    $style=if($bold){[System.Drawing.FontStyle]::Bold}else{[System.Drawing.FontStyle]::Regular}
    $font=[System.Drawing.Font]::new("Segoe UI",[single]$size,$style,[System.Drawing.GraphicsUnit]::Pixel)
    $brush=Paint $g $hex
    try { $g.DrawString([string]$text,$font,$brush,[single]$x,[single]$y) } finally { $brush.Dispose(); $font.Dispose() }
}
function Frame($chapter,$index,$second) {
    $bmp=[System.Drawing.Bitmap]::new($width,$height)
    $g=[System.Drawing.Graphics]::FromImage($bmp)
    try {
        $g.Clear((Color "#0b1119"))
        $g.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        Rect $g "#101925" 0 0 960 58
        Label $g "FactoryOS" 24 "#77d9bb" 25 13 $true
        Label $g "GUIDED PROTOTYPE WALKTHROUGH" 12 "#93a6bb" 690 20
        Label $g $chapter.title 32 "#e9f1fa" 28 76 $true
        Label $g $chapter.sub 17 "#93a6bb" 28 123
        Rect $g "#121c28" 28 172 526 302
        Label $g "PRODUCTION FLOOR" 13 "#77d9bb" 45 186 $true
        $run=$data.($chapter.scene)
        for($j=0;$j -lt 3;$j++){
            $m=$run.data[$j]; $sev=$run.observations[$j].severity
            $col=switch($sev){ "critical" {"#ff6778"} "warning" {"#ffbf61"} default {"#56d8a9"} }
            $x=45+$j*165
            Rect $g "#263547" $x 220 151 146
            Rect $g $col $x 220 151 4
            Rect $g "#526575" ($x+25) 252 98 58
            Rect $g "#3c5263" ($x+25) 300 98 12
            Rect $g $col ($x+64) 240 14 12
            Label $g $m.id 15 "#e9f1fa" ($x+9) 322 $true
            Label $g ($m.temp.ToString()+" C") 15 $col ($x+68) 322
            Label $g $m.name 13 "#93a6bb" ($x+2) 374
        }
        if($run.actions.Count -gt 0){
            $a=$run.actions[0]
            $action=if($a.requiresApproval){"Controlled stop · approval required"}elseif($a.action -eq "inspect_cooling"){"Recommendation · inspect cooling"}else{"Recommendation · inspect bearings"}
            if($index -eq 9){$action="Approved · simulated stop executed"}
            Label $g $action 17 "#ffbf61" 45 420 $true
        } else { Label $g "All machines within limits" 17 "#56d8a9" 45 420 $true }
        Rect $g "#121c28" 570 172 362 302
        Label $g "ORCHESTRATION TRACE" 13 "#77d9bb" 587 186 $true
        for($j=0;$j -lt 4;$j++){
            $y=220+$j*57
            if($chapter.step -eq $j){Rect $g "#193c35" 584 $y 332 49}
            Label $g ("0"+($j+1)) 14 "#77d9bb" 592 ($y+6) $true
            Label $g $run.trace[$j].agent 17 "#e9f1fa" 626 ($y+4) $true
            Label $g "Completed" 12 "#93a6bb" 626 ($y+27)
        }
        Label $g ("Chapter "+($index+1)+" of "+$chapters.Count+"  |  Simulated equipment") 13 "#93a6bb" 28 488
        Rect $g "#263547" 28 521 904 5
        $progress=(($index*$seconds+$second+1)/($chapters.Count*$seconds))*904
        Rect $g "#77d9bb" 28 521 $progress 5
        $ms=[System.IO.MemoryStream]::new()
        try { $bmp.Save($ms,[System.Drawing.Imaging.ImageFormat]::Jpeg); return ,$ms.ToArray() } finally { $ms.Dispose() }
    } finally { $g.Dispose(); $bmp.Dispose() }
}
function Four($w,$s){ $w.Write([System.Text.Encoding]::ASCII.GetBytes($s)) }
function StartChunk($w,$tag){ Four $w $tag; $pos=$w.BaseStream.Position; $w.Write([uint32]0); return $pos }
function EndChunk($w,$pos){
    $end=$w.BaseStream.Position
    $w.BaseStream.Position=$pos; $w.Write([uint32]($end-$pos-4)); $w.BaseStream.Position=$end
    if(($end-$pos-4)%2 -ne 0){$w.Write([byte]0)}
}
function U16($w,$v){$w.Write([uint16]$v)}
function U32($w,$v){$w.Write([uint32]$v)}
$parent=Split-Path -Parent $OutputFile
if($parent){New-Item -ItemType Directory -Force $parent | Out-Null}
$stream=[System.IO.File]::Create($OutputFile)
$w=[System.IO.BinaryWriter]::new($stream)
try {
    $riff=StartChunk $w "RIFF"; Four $w "AVI "
    $hd=StartChunk $w "LIST"; Four $w "hdrl"
    $av=StartChunk $w "avih"
    foreach($v in @(500000,0,0,16,$frames,0,1,0,$width,$height,0,0,0,0)){U32 $w $v}
    EndChunk $w $av
    $sl=StartChunk $w "LIST"; Four $w "strl"
    $sh=StartChunk $w "strh"; Four $w "vids"; Four $w "MJPG"
    U32 $w 0; U16 $w 0; U16 $w 0
    foreach($v in @(0,1,$fps,0,$frames,0,0,0)){U32 $w $v}
    U16 $w 0; U16 $w 0; U16 $w $width; U16 $w $height
    EndChunk $w $sh
    $sf=StartChunk $w "strf"
    U32 $w 40; U32 $w $width; U32 $w $height; U16 $w 1; U16 $w 24
    Four $w "MJPG"; U32 $w ($width*$height*3)
    foreach($v in @(0,0,0,0)){U32 $w $v}
    EndChunk $w $sf; EndChunk $w $sl; EndChunk $w $hd
    $movi=StartChunk $w "LIST"; $moviBase=$w.BaseStream.Position; Four $w "movi"
    $indexList=[System.Collections.Generic.List[object]]::new()
    for($i=0;$i -lt $chapters.Count;$i++){
        for($sec=0;$sec -lt $seconds;$sec++){
            [byte[]]$jpg=Frame $chapters[$i] $i $sec
            for($repeat=0;$repeat -lt $fps;$repeat++){
                $offset=$w.BaseStream.Position-$moviBase
                Four $w "00dc"; U32 $w $jpg.Length; $w.Write($jpg)
                if($jpg.Length%2 -ne 0){$w.Write([byte]0)}
                $indexList.Add(@{offset=$offset;size=$jpg.Length})
            }
        }
    }
    EndChunk $w $movi
    $idx=StartChunk $w "idx1"
    foreach($entry in $indexList){Four $w "00dc"; U32 $w 16; U32 $w $entry.offset; U32 $w $entry.size}
    EndChunk $w $idx; EndChunk $w $riff
} finally { $w.Dispose(); $stream.Dispose() }
Write-Output "Wrote $OutputFile ($($chapters.Count*$seconds) seconds)"
