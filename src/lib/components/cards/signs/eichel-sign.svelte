<script lang="ts">
	import { useCardArt } from '../context';
	import { BROWN, GREEN, GREEN_DEEP, INK, RED, RED_DEEP, YELLOW } from '../palette';

	const art = useCardArt();
	const nut = 'M33 56V28C33 13 41 5 50 5s17 8 17 23v28Z';
	const cup = 'M16 59c0-9 15-13 34-13s34 4 34 13c0 14-15 25-34 25S16 73 16 59Z';
</script>

<!-- Acorn: red and yellow nut in a scaly green cup, on a short stalk -->
<path d="M50 83c0 6-2 10-7 14" fill="none" stroke={INK} stroke-width="6.4" stroke-linecap="round" />
<path
	d="M50 83c0 6-2 10-7 14"
	fill="none"
	stroke={BROWN}
	stroke-width="3.6"
	stroke-linecap="round"
/>
<path
	d="M51 90c3-4 9-5 13-3-1 1.5.6 3-1 4 1.4 1.6 0 3-2 3 0 2-3 2.6-5 1.6-2 1.6-4.6.6-5-1.6Z"
	fill="#d9893a"
	stroke={INK}
	stroke-width="0.9"
	stroke-linejoin="round"
/>
<path d={nut} fill={YELLOW} />
<path d="M50 5c9 0 17 8 17 23v28H50Z" fill={RED} />
<path d="M58 7c6 4 9 11 9 21v28h-7V26c0-9-1-15-2-19Z" fill={RED_DEEP} opacity="0.5" />
<path d="M58 7c6 4 9 11 9 21v28h-7V26c0-9-1-15-2-19Z" fill={art.url('hatch')} opacity="0.5" />
<path
	d="M38 15c-1.5 3-2 6-2 10v14"
	stroke="#fff"
	stroke-opacity="0.55"
	stroke-width="3"
	fill="none"
	stroke-linecap="round"
/>
<path d="M33 41h34v9H33Z" fill={RED} stroke={INK} stroke-width="1" />
<path d="M50 5v36" stroke={INK} stroke-width="0.9" />
<path d={nut} fill="none" stroke={INK} stroke-width="1.7" stroke-linejoin="round" />
<path d={cup} fill={GREEN} />
<path d={cup} fill={art.url('scales')} />
<path d="M84 59c0 14-15 25-34 25-8 0-15-2-21-6 22 2 44-6 55-19Z" fill={GREEN_DEEP} opacity="0.6" />
<path d="M16 59c4 5 18 8 34 8s30-3 34-8" fill="none" stroke={INK} stroke-width="1.1" />
<path d={cup} fill="none" stroke={INK} stroke-width="1.7" />
