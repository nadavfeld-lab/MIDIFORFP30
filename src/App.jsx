import React, { useState, useEffect, useRef } from 'react';
import { Music, Activity, Bluetooth, AlertCircle } from 'lucide-react';
import './App.css';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function getNoteName(noteNumber) {
  const octave = Math.floor(noteNumber / 12) - 1;
  const noteName = NOTE_NAMES[noteNumber % 12];
  return `${noteName}${octave}`;
}

function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [error, setError] = useState(null);
  const [notes, setNotes] = useState([]);
  
  // To keep track of notes to avoid endless list
  const maxNotes = 20;

  const connectPiano = async () => {
    setError(null);
    try {
      if (!navigator.requestMIDIAccess) {
        throw new Error('הדפדפן שלך לא תומך ב-Web MIDI. נסה להשתמש ב-Chrome או באנדרואיד המעודכן.');
      }
      
      const midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      
      let foundDevice = null;
      
      // Iterate through inputs
      for (const input of midiAccess.inputs.values()) {
        const name = input.name || '';
        if (name.includes('Roland') || name.includes('MIDI') || name.includes('FP-30')) {
          foundDevice = input;
          break;
        }
      }
      
      if (foundDevice) {
        foundDevice.onmidimessage = handleMIDIMessage;
        setDeviceInfo(foundDevice.name);
        setIsConnected(true);
      } else {
        // Fallback: If no specific name found, try the first available input
        const firstInput = Array.from(midiAccess.inputs.values())[0];
        if (firstInput) {
          firstInput.onmidimessage = handleMIDIMessage;
          setDeviceInfo(firstInput.name || 'מכשיר לא ידוע');
          setIsConnected(true);
        } else {
          setError('לא נמצא מכשיר MIDI מחובר. ודא שהפסנתר דלוק ומחובר דרך Bluetooth.');
        }
      }
      
      // Listen for state changes (e.g., disconnection)
      midiAccess.onstatechange = (e) => {
        if (e.port.state === 'disconnected') {
          if (foundDevice && e.port.id === foundDevice.id) {
            setIsConnected(false);
            setDeviceInfo(null);
            setError('החיבור לפסנתר נותק.');
          }
        }
      };
      
    } catch (err) {
      setError(err.message || 'שגיאה בהתחברות. ודא שאישרת הרשאות MIDI.');
      console.error('MIDI Connection Error:', err);
    }
  };

  const handleMIDIMessage = (message) => {
    const [command, note, velocity] = message.data;
    
    // Command 144 (0x90) to 159 (0x9F) are Note On messages
    // Sometimes Velocity 0 is used as Note Off
    if (command >= 144 && command <= 159) {
      if (velocity > 0) {
        setNotes(prev => {
          const newNotes = [{
            id: Date.now() + Math.random(),
            note,
            velocity,
            name: getNoteName(note),
            time: new Date().toLocaleTimeString('he-IL', { hour12: false })
          }, ...prev];
          return newNotes.slice(0, maxNotes);
        });
      }
    }
  };

  return (
    <div className="app-container" dir="rtl">
      <header className="header">
        <h1 className="title">פסנתר חכם</h1>
        <p className="subtitle">חיבור קל ל-Roland FP-30 שלך</p>
      </header>

      <main className="main-content">
        {!isConnected ? (
          <div className="connect-section">
            <div className="piano-icon-container">
              <Music className="piano-icon" size={64} />
            </div>
            <button className="connect-button" onClick={connectPiano}>
              <Bluetooth className="btn-icon" size={24} />
              <span>חבר פסנתר</span>
            </button>
            {error && (
              <div className="error-message">
                <AlertCircle size={20} />
                <p>{error}</p>
              </div>
            )}
            <p className="hint">ודא שה-Bluetooth במכשיר שלך פועל והפסנתר במצב צימוד (Pairing).</p>
          </div>
        ) : (
          <div className="active-section">
            <div className="status-badge connected">
              <span className="dot pulse"></span>
              מחובר: {deviceInfo}
            </div>
            
            <div className="notes-display">
              <div className="notes-header">
                <h2>תווים אחרונים</h2>
                <Activity size={20} className="activity-icon" />
              </div>
              
              <div className="notes-list">
                {notes.length === 0 ? (
                  <div className="empty-state">
                    <p>ממתין לנגינה...</p>
                    <span className="pulse-text">🎵 לחץ על קליד בפסנתר 🎵</span>
                  </div>
                ) : (
                  notes.map((n, i) => (
                    <div key={n.id} className="note-card" style={{ animationDelay: `${i * 0.05}s` }}>
                      <div className="note-main">
                        <span className="note-name">{n.name}</span>
                        <span className="note-number">תו #{n.note}</span>
                      </div>
                      <div className="velocity-container">
                        <span className="velocity-label">עוצמה</span>
                        <div className="velocity-bar-bg">
                          <div 
                            className="velocity-bar-fill" 
                            style={{ width: `${(n.velocity / 127) * 100}%` }}
                          ></div>
                        </div>
                        <span className="velocity-value">{n.velocity}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
