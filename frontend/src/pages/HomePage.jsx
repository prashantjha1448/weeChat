import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Video, Globe, Tv, ArrowRight, MessageSquare } from 'lucide-react';
import { getActiveRoomsApi } from '../services/customRoom.services';

/**
 * HomePage — Home Screen (Light Apple Glass Palette)
 */
const Home = () => {
    const navigate = useNavigate();
    const [liveRooms, setLiveRooms] = useState([]);
    const [loadingRooms, setLoadingRooms] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const loadRooms = async () => {
            try {
                const res = await getActiveRoomsApi();
                if (!isMounted) return;
                const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
                setLiveRooms(list.slice(0, 3));
            } catch (err) {
                console.warn('[DISCOVER LIVE ROOMS NOTICE]', err?.message);
            } finally {
                if (isMounted) setLoadingRooms(false);
            }
        };
        loadRooms();
        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <div className="w-full flex flex-col gap-6 pt-3 pb-6 text-left">
            {/* 1. Feature Banner: Make a connection (matches D01 hero layout cleanly in light Apple theme) */}
            <section
                aria-label="Featured connection banner"
                className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#EFEAFF] via-[#F4F1FF] to-[#E6F0FF] border border-neutral-200/90 shadow-xs min-h-[300px] lg:h-[342px] flex flex-col lg:flex-row items-stretch"
            >
                {/* Left Hero Copy */}
                <div className="flex-1 flex flex-col justify-center items-start gap-3.5 p-6 sm:p-8 lg:pl-9 lg:pr-7 lg:py-7 z-10">
                    <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#1D1D1F] text-white text-[11px] font-semibold tracking-wide">
                        <Video className="w-3 h-3 text-[#C8B6FF]" />
                        THE SOCIAL VIDEO CLUB
                    </span>

                    <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.04em] leading-[0.98] text-[#1D1D1F] max-w-[490px]">
                        Good chats start with a hello.
                    </h1>

                    <p className="text-sm sm:text-[15px] font-medium leading-[1.35] text-[#52525B] max-w-[410px]">
                        Meet someone new face to face, or drop into a room that feels like your kind of crowd.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate('/home/match')}
                        className="mt-1 inline-flex items-center gap-2.5 h-11 px-4 rounded-[12px] bg-[#1D1D1F] hover:bg-black text-white text-[13px] font-bold transition-all cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                    >
                        <span>Find a match</span>
                        <ArrowRight className="w-4 h-4" />
                    </button>
                </div>

                {/* Right Hero Portrait */}
                <div className="relative w-full h-56 sm:h-64 lg:h-full lg:w-[50%] shrink-0 overflow-hidden">
                    <img
                        src="/figma-assets/hero-portrait.jpg"
                        alt="Friend smiling during a Wizz-Me live video conversation"
                        className="w-full h-full object-cover object-center"
                    />
                    <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#1D1D1F]/90 backdrop-blur-md text-white text-[11px] font-semibold tracking-wide">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        VIDEO CHATS / 18+ ONLY
                    </span>
                </div>
            </section>

            {/* 2. Find your kind of chat — 3 Connection Mode Cards */}
            <section className="flex flex-col gap-3.5">
                <div>
                    <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.02em] text-[#1D1D1F]">
                        Find your kind of chat
                    </h2>
                    <p className="text-[13px] text-[#52525B] mt-0.5">
                        Start with a format that feels right for you.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Card 1: Random */}
                    <button
                        type="button"
                        onClick={() => navigate('/home/match')}
                        className="group text-left bg-white hover:bg-neutral-50/70 border border-neutral-200/80 hover:border-neutral-300 rounded-[16px] p-5 flex flex-col gap-2.5 transition-all shadow-2xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                    >
                        <div className="w-full flex items-center justify-between">
                            <div className="w-9 h-9 rounded-[10px] bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center">
                                <Globe className="w-5 h-5" />
                            </div>
                            <span className="text-[10px] font-bold tracking-[0.08em] text-[#636369] uppercase">
                                01 / RANDOM MATCH
                            </span>
                        </div>
                        <h3 className="text-[20px] font-bold tracking-tight text-[#1D1D1F]">Random</h3>
                        <p className="text-xs text-[#52525B] leading-relaxed">
                            One new person. A little less noise.
                        </p>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 pt-1">
                            <span>Explore</span>
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                    </button>

                    {/* Card 2: Video Rooms */}
                    <button
                        type="button"
                        onClick={() => navigate('/home/rooms')}
                        className="group text-left bg-white hover:bg-neutral-50/70 border border-neutral-200/80 hover:border-neutral-300 rounded-[16px] p-5 flex flex-col gap-2.5 transition-all shadow-2xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                    >
                        <div className="w-full flex items-center justify-between">
                            <div className="w-9 h-9 rounded-[10px] bg-rose-50 border border-rose-200/80 text-rose-700 flex items-center justify-center">
                                <Tv className="w-5 h-5" />
                            </div>
                            <span className="text-[10px] font-bold tracking-[0.08em] text-[#636369] uppercase">
                                02 / GROUP VIDEO
                            </span>
                        </div>
                        <h3 className="text-[20px] font-bold tracking-tight text-[#1D1D1F]">Video rooms</h3>
                        <p className="text-xs text-[#52525B] leading-relaxed">
                            Join a public room or host one for your people.
                        </p>
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 pt-1">
                            <span>Explore</span>
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                    </button>
                </div>
            </section>

            {/* 3. Live Rooms Preview */}
            <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1D1D1F]">
                        Live rooms
                    </h2>
                    <button
                        type="button"
                        onClick={() => navigate('/home/rooms')}
                        className="inline-flex items-center gap-1 text-[13px] font-bold text-[#0071E3] hover:underline cursor-pointer"
                    >
                        <span>Browse all rooms</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                </div>

                {loadingRooms ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-[75px] rounded-[15px] bg-white border border-neutral-200/80 animate-pulse" />
                        ))}
                    </div>
                ) : liveRooms.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {liveRooms.map((room) => (
                            <button
                                key={room._id || room.roomId}
                                type="button"
                                onClick={() => navigate(`/home/rooms/${room.roomId}`)}
                                className="group h-[75px] px-3 rounded-[15px] bg-white hover:bg-neutral-50 border border-neutral-200/80 hover:border-neutral-300 flex items-center gap-3 text-left transition-all shadow-2xs cursor-pointer"
                            >
                                <div className="w-10 h-10 rounded-[11px] bg-[#F2F2F7] border border-neutral-200/70 text-[#1D1D1F] flex items-center justify-center shrink-0">
                                    <MessageSquare className="w-5 h-5 text-[#0071E3]" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-[13px] font-bold text-[#1D1D1F] truncate">
                                        {room.title}
                                    </p>
                                    <p className="text-[11px] text-[#52525B] truncate">
                                        {room.category || 'Social'} · {room.participants?.length || 0} of {room.maxParticipants || 12} seats
                                    </p>
                                </div>
                                <ArrowRight className="w-4 h-4 text-[#52525B] group-hover:text-black group-hover:translate-x-0.5 transition-all shrink-0" />
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-[16px] bg-white border border-neutral-200/80 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-bold text-[#1D1D1F]">No public rooms live right now</p>
                            <p className="text-xs text-[#52525B]">Start your own public lounge or private invite room.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate('/home/rooms')}
                            className="px-4 py-2 rounded-xl bg-[#1D1D1F] text-white text-xs font-bold hover:bg-black cursor-pointer shrink-0"
                        >
                            + Create or browse rooms
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
};

export default Home;
