import { useEffect, useState } from 'react';
import { getApiHealth } from './services/api';

function App() {
    const [apiStatus, setApiStatus] = useState('Verificando...');
    const [apiMessage, setApiMessage] = useState('');

    useEffect(() => {
        getApiHealth()
            .then((data) => {
                setApiStatus('Conectado');
                setApiMessage(data.message);
            })
            .catch(() => {
                setApiStatus('Desconectado');
                setApiMessage('Não foi possível conectar ao backend.');
            });
    }, []);

    return (
        <main>
            <h1>Sistema de Gestão para a Cafeteria UFSCar</h1>
            <p>Aplicação em desenvolvimento.</p>

            <section>
                <h2>Conexão com o backend</h2>
                <p>Status: {apiStatus}</p>
                <p>{apiMessage}</p>
            </section>
        </main>
    )
}

export default App;