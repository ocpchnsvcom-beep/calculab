#!/usr/bin/env bash
P=com.sonoishipper.app
mkdir -p /tmp/shots
shot() { sleep 4; adb exec-out screencap -p > /tmp/shots/$1.png; adb shell dumpsys activity services $P | grep -E "ServiceRecord|isForeground" > /tmp/shots/$1.txt; }
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell pm grant $P android.permission.RECORD_AUDIO
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell appops set $P SYSTEM_ALERT_WINDOW allow
adb logcat -c
adb shell am start -W -n $P/.MainActivity
sleep 15; shot 1-in-app
adb shell input keyevent KEYCODE_HOME; shot 2-home
adb shell am start -a android.settings.SETTINGS; shot 3-other-app
adb shell input keyevent KEYCODE_HOME
adb shell input keyevent KEYCODE_APP_SWITCH; sleep 3
adb shell input swipe 540 1200 540 100 200; sleep 2
adb shell input keyevent KEYCODE_HOME; shot 4-after-swipe-away
# giữ bong bóng (vị trí mặc định sát mép phải)
read W H <<< "$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1 | tr x ' ')"
D=$(adb shell wm density | grep -oE '[0-9]+' | tail -1)
X=$(( W - 40 * D / 160 )); Y=$(( (240 + 32) * D / 160 + 130 ))
adb shell input swipe $X $Y $X $Y 4000 &
sleep 2; adb exec-out screencap -p > /tmp/shots/5-holding.png; wait
shot 6-released
adb logcat -d | grep -E "AndroidRuntime|FATAL|$P|SpeechRecognizer" | tail -150 > /tmp/shots/log.txt
true
