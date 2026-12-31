#!/bin/bash
# bash tests/all.sh [parts]   every check, four at a time. It prints what went wrong
cd "$(dirname "$0")"; O=${OUT:-/tmp/proto-$$}; mkdir -p $O; P=${@:-todo stats month threads year events week page zoom tour first empty show app times note cancel calm plan}
printf '%s\n' $P | xargs -P 4 -I{} sh -c "timeout 170 node screens.js {} > $O/{} 2>&1"
[ $# = 0 ] && for x in curve flow; do timeout 170 node screens.js $x > $O/$x 2>&1; P="$P $x"; done
for x in $P; do e=$(grep '^ERR\|^UR' $O/$x | head -1 | cut -c1-300); echo "$x: ${e:-DID NOT FINISH, see $O/$x}"; done
[ $# = 0 ] && { node glide.js | tail -1; node shaky.js | tail -1; echo "meet.js: $(node meet.js | tail -1)"; for x in motion clock fly sheet week analytics journal now templates salah ticks quiet colors alarms settings; do echo "$x.js: $(node $x.js | grep -v "Not impl\|^\[\?\]\?$" | tail -1 | cut -c1-200)"; done; node routine.js | grep ' bad '; }
exit 0
