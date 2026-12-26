import {useEffect, useState} from 'react';
import {AppState} from 'react-native';
import {checkPin, hasPin, removePin, replacePin} from '../database/pin';

import {verifyBackupPin} from '../database/beforeUpdate';

export type PinAction = 'backup' | 'unlock' | 'change' | 'remove';

export function usePin(action: PinAction, onDone: () => void) {
  const [existing] = useState(() => action === 'backup' || hasPin());
  const [current, setCurrent] = useState('');
  const [candidate, setCandidate] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const setup = (!existing && action !== 'remove') || !!current;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        setPin('');
        setCandidate('');
        setCurrent('');
        setError('');
      }
    });
    return () => subscription.remove();
  }, []);

  function verify(code: string) {
    const correct = action === 'backup' ? verifyBackupPin(code) : checkPin(code, false);
    if (!correct) return setError('PIN incorrecto. Intentá de nuevo.');
    if (action === 'change') return setCurrent(code);
    if (action === 'remove' && !removePin(code)) {
      return setError('Hay datos protegidos. Podés cambiar el PIN y conservarlos.');
    }
    onDone();
  }

  function save(code: string) {
    if (!candidate) return setCandidate(code);
    if (candidate !== code) {
      setCandidate('');
      return setError('Los PIN no coinciden. Empezá de nuevo.');
    }
    const saved = current ? replacePin(current, code) : checkPin(code, true);
    if (saved) onDone();
    else setError('No se guardó el PIN. Volvé a iniciar el cambio.');
  }

  function press(digit: string) {
    setError('');
    const next = digit === 'delete' ? pin.slice(0, -1) : pin + digit;
    setPin(next.length === 4 ? '' : next);
    if (next.length !== 4) return;
    try {
      if (setup) save(next);
      else verify(next);
    } catch {
      setError('No se pudo comprobar o guardar tu PIN. Volvé a intentar.');
    }
  }

  const prompt = action === 'unlock' ? 'Ingresá tu PIN' : 'Ingresá tu PIN actual';
  const newTitle = current ? 'Elegí tu nuevo PIN' : 'Creá tu PIN';
  const title = setup ? (candidate ? 'Repetí el PIN' : newTitle) : prompt;
  return {pin, press, title, error, setup};
}
