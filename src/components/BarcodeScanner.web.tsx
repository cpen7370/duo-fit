// Web (iPhone home screen app and browsers): scans with the camera through ZXing,
// since iPhone browsers have no built-in barcode reader.
import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, C, Sub } from './ui';

export function BarcodeScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let stop: (() => void) | null = null;
    let live = true;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        const { DecodeHintType, BarcodeFormat } = await import('@zxing/library');
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]);
        const reader = new BrowserMultiFormatReader(hints);
        let done = false;
        const controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, video.current!, (res) => {
          if (res && !done) {
            done = true;
            controls.stop();
            onCode(res.getText());
          }
        });
        if (!live) controls.stop();
        stop = () => controls.stop();
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setErr(
          name === 'NotAllowedError'
            ? 'The camera is blocked for Duo Fit. On iPhone: Settings, then Safari (or Apps, Safari), then Camera, then Allow. Or type the barcode number below.'
            : 'This browser could not open the camera. You can type the barcode number below.',
        );
      }
    })();
    return () => {
      live = false;
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View>
      {err ? (
        <Sub style={{ color: C.bad, marginBottom: 6 }}>{err}</Sub>
      ) : (
        <View style={{ height: 240, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000' }}>
          {React.createElement('video', { ref: video, muted: true, playsInline: true, autoPlay: true, style: { width: '100%', height: '100%', objectFit: 'cover' } })}
          <View pointerEvents="none" style={{ position: 'absolute', left: '12%', right: '12%', top: '50%', height: 2, backgroundColor: C.accent }} />
        </View>
      )}
      {!err ? <Text style={{ color: C.sub, marginTop: 6 }}>Hold the barcode across the orange line. It scans by itself.</Text> : null}
      <Button small kind="ghost" title="Cancel" onPress={onClose} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}
