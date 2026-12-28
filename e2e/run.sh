set -e
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
start() { adb shell am start -W -n com.fasthand.work/.MainActivity >/dev/null; sleep 12; adb forward --remove-all; s="$(adb shell cat /proc/net/unix | grep -o 'webview_devtools_remote_[0-9]*' | tail -1)"; adb forward tcp:9222 localabstract:$s; }
start; node e2e/t.mjs first; adb exec-out screencap -p > shot1.png
adb shell am force-stop com.fasthand.work; sleep 2
adb shell cmd connectivity airplane-mode enable || true
start; node e2e/t.mjs second; adb exec-out screencap -p > shot2.png
adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime: |Capacitor/Console.*(E|rror)" | head -20 || true
