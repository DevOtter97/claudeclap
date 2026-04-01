Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Threading;

public class ConInput {
    [DllImport("kernel32.dll", SetLastError=true)]
    public static extern IntPtr GetStdHandle(int nStdHandle);

    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    public struct KEY_EVENT_RECORD {
        public bool bKeyDown;
        public ushort wRepeatCount;
        public ushort wVirtualKeyCode;
        public ushort wVirtualScanCode;
        public char UnicodeChar;
        public uint dwControlKeyState;
    }

    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    public struct INPUT_RECORD {
        public ushort EventType;
        public KEY_EVENT_RECORD KeyEvent;
    }

    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    public static extern bool WriteConsoleInput(IntPtr hConsoleInput, INPUT_RECORD[] lpBuffer, uint nLength, out uint lpNumberOfEventsWritten);

    public static void ScheduleEnter(int delayMs) {
        ThreadPool.QueueUserWorkItem(state => {
            Thread.Sleep(delayMs);
            var handle = GetStdHandle(-10);
            var recs = new INPUT_RECORD[2];
            recs[0].EventType = 1;
            recs[0].KeyEvent.bKeyDown = true;
            recs[0].KeyEvent.wRepeatCount = 1;
            recs[0].KeyEvent.wVirtualKeyCode = 0x0D;
            recs[0].KeyEvent.wVirtualScanCode = 0x1C;
            recs[0].KeyEvent.UnicodeChar = '\r';
            recs[1].EventType = 1;
            recs[1].KeyEvent.bKeyDown = false;
            recs[1].KeyEvent.wRepeatCount = 1;
            recs[1].KeyEvent.wVirtualKeyCode = 0x0D;
            recs[1].KeyEvent.wVirtualScanCode = 0x1C;
            recs[1].KeyEvent.UnicodeChar = '\r';
            uint written;
            bool ok = WriteConsoleInput(handle, recs, 2, out written);
            Console.WriteLine("INJECT result: " + ok + ", written: " + written);
        });
    }
}
'@

Write-Host "Scheduling Enter injection in 2 seconds..."
[ConInput]::ScheduleEnter(2000)

Write-Host "Waiting for Read-Host (should auto-accept in ~2s)..."
$val = Read-Host "Press Enter"
Write-Host "SUCCESS: Read-Host returned. val='$val'"
