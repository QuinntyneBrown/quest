# Protocol

The Echelon Bluetooth reference, carried over from Telo Ride 1:

- [`echelon-ble-messages.md`](echelon-ble-messages.md): the messages, by name.
- [`echelon-ble-frames.md`](echelon-ble-frames.md): the bytes, down to the bit.

They were written for Wattzup, the app Telo Ride grew from, so the frames page still says
"Wattzup" for the app, cites that project's requirement numbers (`L2-…`) and its prototype's
packet capture. The bytes are the bike's and hold for Quest; the requirement numbers do not.

Quest has added one frame to the frames page: the `A3` resistance range reply, which the capture
does not hold. It is marked **Reported** there until a real bike confirms it.
