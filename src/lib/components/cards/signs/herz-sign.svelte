<script lang="ts">
	import { useCardArt } from '../context';
	import { INK, RED, RED_DEEP } from '../palette';

	const art = useCardArt();
	const outline =
		'M50 94C37 80 7 62 7 34 7 18 19 7 32 7c9 0 15 5 18 13 3-8 9-13 18-13 13 0 25 11 25 27 0 28-30 46-43 60Z';
	const shadow =
		'M50 20c3-8 9-13 18-13 13 0 25 11 25 27 0 28-30 46-43 60 5-15 7-31 5-47-1-10-2-18-5-27Z';
</script>

<!-- Tell-pattern heart: bright left lobe, the right side folded into shadow -->
<path d={outline} fill={RED} />
<path d={shadow} fill={RED_DEEP} opacity="0.5" />
<path d={shadow} fill={art.url('hatch')} opacity="0.55" />
<path d="M50 20c3 9 4 17 5 27 2 16 0 32-5 47" fill="none" stroke={INK} stroke-width="0.9" />
<path
	d="M15 31c1-9 8-15 16-15"
	fill="none"
	stroke="#fff"
	stroke-opacity="0.45"
	stroke-width="3.2"
	stroke-linecap="round"
/>
<path d={outline} fill="none" stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
