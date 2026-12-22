; Remembers the language chosen in the installer so the app starts in it.
!macro customInstall
  FileOpen $9 "$INSTDIR\resources\language.txt" w
  FileWrite $9 "$LANGUAGE"
  FileClose $9
!macroend
