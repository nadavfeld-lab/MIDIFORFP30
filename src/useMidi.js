import { useState, useCallback } from 'react';

// עוזר לנו להמיר את מספר התו לשם שלו
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function getNoteName(noteNumber) {
  const octave = Math.floor(noteNumber / 12) - 1;
  const noteName = NOTE_NAMES[noteNumber % 12];
  return `${noteName}${octave}`;
}

export function useMidi() {
  const [isConnected, setIsConnected] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [error, setError] = useState(null);
  const [lastNote, setLastNote] = useState(null);

  const connect = useCallback(async () => {
    setError(null);
    try {
      if (!navigator.requestMIDIAccess) {
        throw new Error('Web MIDI לא נתמך בדפדפן זה.');
      }
      
      const midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      let foundDevice = null;
      
      // חיפוש המכשיר לפי שם
      for (const input of midiAccess.inputs.values()) {
        const name = input.name || '';
        if (name.includes('Roland') || name.includes('MIDI') || name.includes('FP-30')) {
          foundDevice = input;
          break;
        }
      }
      
      if (!foundDevice) {
        // אם לא מצאנו בשם מפורש, ניקח את המכשיר הראשון שזמין
        foundDevice = Array.from(midiAccess.inputs.values())[0];
      }

      if (foundDevice) {
        foundDevice.onmidimessage = (message) => {
          const [command, note, velocity] = message.data;
          // מזהה לחיצה על תו
          if (command >= 144 && command <= 159 && velocity > 0) {
            setLastNote({
              note,
              velocity,
              name: getNoteName(note)
            });
          }
        };
        
        setDeviceInfo(foundDevice.name);
        setIsConnected(true);
      } else {
        setError('לא נמצא מכשיר MIDI מחובר.');
      }
      
      // מאזין לניתוקים
      midiAccess.onstatechange = (e) => {
        if (e.port.state === 'disconnected' && foundDevice && e.port.id === foundDevice.id) {
          setIsConnected(false);
          setDeviceInfo(null);
        }
      };
      
    } catch (err) {
      setError(err.message || 'שגיאה בהתחברות.');
    }
  }, []);

  return { isConnected, deviceInfo, error, lastNote, connect };
}
