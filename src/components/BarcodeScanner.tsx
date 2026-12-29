// Android: scans with the phone camera through expo-camera.
import React, { useRef } from 'react';
import { Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, C, Sub } from './ui';

export function BarcodeScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const [perm, ask] = useCameraPermissions();
  const done = useRef(false);
  if (!perm) return null;
  if (!perm.granted) {
    return (
      <View>
        <Sub style={{ marginBottom: 8 }}>Duo Fit needs the camera to read barcodes. Nothing is recorded or saved.</Sub>
        {perm.canAskAgain ? <Button title="Allow the camera" onPress={ask} /> : <Sub>The camera is turned off for Duo Fit. Turn it on in your phone's Settings, under Apps, Duo Fit, Permissions.</Sub>}
        <Button small kind="ghost" title="Cancel" onPress={onClose} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
      </View>
    );
  }
  return (
    <View>
      <View style={{ height: 240, borderRadius: 14, overflow: 'hidden', backgroundColor: '#000' }}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={(r) => {
            if (done.current || !r.data) return;
            done.current = true;
            onCode(r.data);
          }}
        />
        <View pointerEvents="none" style={{ position: 'absolute', left: '12%', right: '12%', top: '40%', height: 2, backgroundColor: C.accent }} />
      </View>
      <Text style={{ color: C.sub, marginTop: 6 }}>Hold the barcode inside the box. It scans by itself.</Text>
      <Button small kind="ghost" title="Cancel" onPress={onClose} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}
