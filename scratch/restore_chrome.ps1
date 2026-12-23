Add-Type @"
  using System;
  using System.Text;
  using System.Runtime.InteropServices;
  public class Win32Helper {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")]
    public static extern bool EnumWindows(EnumWindowsProc enumProc, IntPtr lParam);
    [DllImport("user32.dll")]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder strText, int maxCount);
    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
  }
"@

[Win32Helper]::EnumWindows({
  param($hWnd, $lParam)
  $sb = New-Object System.Text.StringBuilder 256
  [Win32Helper]::GetWindowText($hWnd, $sb, 256) | Out-Null
  $title = $sb.ToString()
  if ($title -like "*Milanote*" -or $title -like "*Chrome*") {
    Write-Host "Found Chrome Window: $title (Handle: $hWnd)"
    [Win32Helper]::ShowWindow($hWnd, 9)
    [Win32Helper]::SetForegroundWindow($hWnd)
  }
  return $true
}, [IntPtr]::Zero)
