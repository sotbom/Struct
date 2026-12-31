#!/bin/bash
# Starts an Android 15 phone on a GitHub build machine and waits until it's on
set -e
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
sdk="$ANDROID_HOME/cmdline-tools/latest/bin"; image="system-images;android-35;google_apis;x86_64"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
(yes 2>/dev/null || true) | "$sdk/sdkmanager" --install platform-tools emulator "$image" > /dev/null
echo no | "$sdk/avdmanager" create avd -n phone -k "$image" -d pixel_5 --force
# a budget phone's screen, 720 x 1600, from the start: changing it later leaves Android's own bars half resized
ini="$ANDROID_AVD_HOME/phone.avd/config.ini"; sed -i -E '/^(hw.lcd|skin|disk.dataPartition|showDeviceFrame)/d' "$ini"
printf '%s\n' hw.lcd.width=720 hw.lcd.height=1600 hw.lcd.density=320 skin.name=720x1600 skin.path=720x1600 showDeviceFrame=no disk.dataPartition.size=4G >> "$ini"
echo "$ANDROID_HOME/platform-tools" >> "$GITHUB_PATH"; adb="$ANDROID_HOME/platform-tools/adb"
# swangle draws like a real phone's graphics. The older swiftshader_indirect stops for good at a color blend with more than two colors
nohup "$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swangle_indirect -memory 4096 -cores 4 > emulator.log 2>&1 &
for i in $(seq 120); do
  [ "$("$adb" shell getprop sys.boot_completed 2>/dev/null)" = 1 ] && { sleep 20; "$adb" wait-for-device; exit 0; } # it is busy for a while after its first start
  kill -0 $! 2>/dev/null || break; sleep 2
done
tail -40 emulator.log; df -h .; exit 1
