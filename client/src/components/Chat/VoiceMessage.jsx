import { HOST } from '@/utils/ApiRoutes';
import React, { useEffect, useRef, useState } from 'react';
import { FaPlay, FaStop } from 'react-icons/fa';
import WaveSurfer from 'wavesurfer.js';

function VoiceMessage({ message }) {
	const [audioMessage, setAudioMessage] = useState(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [waveformReady, setWaveformReady] = useState(false);
	const [currentPlaybackTime, setCurrentPlaybackTime] = useState(0);
	const [totalDuration, setTotalDuration] = useState(0);
	const waveformRef = useRef(null);
	const waveform = useRef(null);

	useEffect(() => {
		if (waveform.current === null) {
			waveform.current = WaveSurfer.create({
				container: waveformRef.current,
				waveColor: '#94a3b8',
				progressColor: '#6366f1',
				cursorColor: '#6366f1',
				barWidth: 2,
				barHeight: 5,
				height: 20,
				responsive: true,
			});
			waveform.current.on('finish', () => {
				setIsPlaying(false);
			});
		}
		return () => {
			waveform.current.destroy();
		};
	}, []);

	useEffect(() => {
		const audioURL = message.message.startsWith('http')
			? message.message
			: `${HOST}/${message.message}`;
		const audio = new Audio(audioURL);
		setAudioMessage(audio);
		setWaveformReady(true);
		waveform.current.load(audioURL);
		waveform.current.on('ready', () => {
			setTotalDuration(waveform.current.getDuration());
		});
	}, [message.message]);

	const handlePlayAudio = () => {
		if (audioMessage) {
			waveform.current.stop();
			waveform.current.play();
			audioMessage.play();
			setIsPlaying(true);
		}
	};

	const handlePauseAudio = () => {
		if (audioMessage) {
			waveform.current.stop();
			audioMessage.pause();
			setIsPlaying(false);
		}
	};

	useEffect(() => {
		if (audioMessage) {
			const updatePlaybackTime = () => {
				setCurrentPlaybackTime(audioMessage.currentTime);
			};
			audioMessage.addEventListener('timeupdate', updatePlaybackTime);
			return () => {
				audioMessage.removeEventListener('timeupdate', updatePlaybackTime);
			};
		}
	}, [audioMessage]);

	const formatTime = (time) => {
		const minutes = Math.floor(time / 60);
		const seconds = Math.floor(time % 60);
		return `${minutes.toString().padStart(2, '0')}:${seconds
			.toString()
			.padStart(2, '0')}`;
	};

	// The surrounding bubble (ChatContainer) shows the time and ticks.
	return (
		<div className="flex items-center gap-3 py-1">
			<button
				onClick={isPlaying ? handlePauseAudio : handlePlayAudio}
				className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow hover:bg-accent-strong"
				aria-label={isPlaying ? 'Stop' : 'Play voice message'}
			>
				{isPlaying ? <FaStop size={12} /> : <FaPlay size={12} className="ml-0.5" />}
			</button>
			<div className="flex flex-col gap-1">
				<div className="w-44 sm:w-56" ref={waveformRef} />
				<span className="text-[11px] text-bubble-meta">
					{formatTime(isPlaying ? currentPlaybackTime : totalDuration)}
				</span>
			</div>
		</div>
	);
}

export default VoiceMessage;
