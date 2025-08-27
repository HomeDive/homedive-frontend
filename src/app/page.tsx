'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getFeatureIcon } from '../components/icons/FeatureIcons';

// Feature labels mapping for user-friendly display
const FEATURE_LABELS = {
  distance_from_airport_km: "Airport Distance",
  ptal_23: "Public Transport", 
  distance_from_hospital_km: "Hospital Distance",
  constituency_good_access_nat: "Nature Access",
  avg_sexual_offences_pm: "Female Safety",
  'broadband%': "Broadband Speed",
  'air_quality%': "Air Quality",
  'school_outcomes%': "School Outcomes",
  schools_per_10k: "School Density",
  crimes_p1k_py: "Crime Rate",
  'med_house_price_24£': "House Price"
};

// Helper function to format constituency name
const formatConstituencyName = (name: string): string => {
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .replace(/\s+and\s+/g, ' & ');
};

// Helper function to format feature values
const formatFeatureValue = (featureName: string, value: number): string => {
  if (featureName === 'distance_from_airport_km' || featureName === 'distance_from_hospital_km') {
    return `${value.toFixed(2)}km`;
  } else if (featureName === 'med_house_price_24£') {
    return `£${value.toFixed(0)}`;
  } else {
    return value.toFixed(2);
  }
};

// Helper function to get random features
const getRandomFeatures = (allFeatures: string[], count: number): string[] => {
  const shuffled = [...allFeatures].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

// Helper function to process search results
const processSearchResults = (data: any) => {
  const extractedFeatures = data.featuresMean || {};
  const topResults = data.results || [];
  
  // Get all available features
  const allFeatureNames = Object.keys(FEATURE_LABELS);
  
  return topResults.slice(0, 3).map((result: any) => {
    // Get extracted features for this result
    const extractedFeatureNames = Object.keys(extractedFeatures);
    let selectedFeatures: string[];
    
    if (extractedFeatureNames.length === 4) {
      selectedFeatures = extractedFeatureNames;
    } else if (extractedFeatureNames.length > 4) {
      // Randomly select 4 from extracted features
      selectedFeatures = getRandomFeatures(extractedFeatureNames, 4);
    } else {
      // Supplement with random features to get to 4
      const needed = 4 - extractedFeatureNames.length;
      const randomFeatures = getRandomFeatures(
        allFeatureNames.filter(f => !extractedFeatureNames.includes(f)), 
        needed
      );
      selectedFeatures = [...extractedFeatureNames, ...randomFeatures];
    }
    
    // Create feature objects
    const features = selectedFeatures.map(featureName => ({
      name: featureName,
      displayName: FEATURE_LABELS[featureName as keyof typeof FEATURE_LABELS] || featureName,
      displayValue: formatFeatureValue(featureName, extractedFeatures[featureName] || Math.random())
    }));
    
    return {
      constituencyName: result.constituency_name || result.name,
      displayName: formatConstituencyName(result.constituency_name || result.name),
      features
    };
  });
};

export default function Home() {
  const pillWrapperRef = useRef<HTMLDivElement>(null);
  const backgroundPillRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const [prefetchedImages, setPrefetchedImages] = useState<string[]>([]);
  const [shuffledImages, setShuffledImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isClearing, setIsClearing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [placeholderText, setPlaceholderText] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [isPlaceholderTyping, setIsPlaceholderTyping] = useState(true);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [wasInterrupted, setWasInterrupted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [loadingTextOpacity, setLoadingTextOpacity] = useState(0);
  const [loadingTextTransform, setLoadingTextTransform] = useState('translateY(6px)');
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  const shuffleRef = useRef<NodeJS.Timeout | null>(null);
  const [isCardShuffling, setIsCardShuffling] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [savedItems, setSavedItems] = useState<Set<string>>(new Set());

  // Function to toggle saved state
  const toggleSaved = (constituencyId: string) => {
    setSavedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(constituencyId)) {
        newSet.delete(constituencyId);
      } else {
        newSet.add(constituencyId);
      }
      return newSet;
    });
  };

  // GSS Code mapping for constituency images
  const getImagePath = (constituencyName: string, quality: 'hq' | 'lq' = 'hq') => {
    const gssMapping: { [key: string]: string } = {
      'barking': 'E14001073',
      'battersea': 'E14001081',
      'beckenham+penge': 'E14001083',
      'bermondsey+old_southwark': 'E14001085',
      'bethnal_green+stepney': 'E14001086',
      'bexleyheath+crayford': 'E14001089',
      'brent_east': 'E14001122',
      'brent_west': 'E14001123',
      'brentford+isleworth': 'E14001124',
      'bromley+biggin_hill': 'E14001137',
      'carshalton+wallington': 'E14001153',
      'chelsea+fulham': 'E14001160',
      'chingford+woodford_green': 'E14001167',
      'chipping_barnet': 'E14001169',
      'cities_of_london_and_westminster': 'E14001172',
      'clapham+brixton_hill': 'E14001175',
      'croydon_east': 'E14001186',
      'croydon_south': 'E14001187',
      'croydon_west': 'E14001188',
      'dagenham+rainham': 'E14001189',
      'dulwich+west_norwood': 'E14001205',
      'ealing_central+acton': 'E14001207',
      'ealing_north': 'E14001208',
      'ealing_southall': 'E14001209',
      'east_ham': 'E14001213',
      'edmonton+winchmore_hill': 'E14001221',
      'eltham+chislehurst': 'E14001223',
      'enfield_north': 'E14001225',
      'erith+thamesmead': 'E14001229',
      'feltham+heston': 'E14001236',
      'finchley+golders_green': 'E14001238',
      'greenwich+woolwich': 'E14001257',
      'hackney_north+stoke_newington': 'E14001259',
      'hackney_south+shoreditch': 'E14001260',
      'hammersmith+chiswick': 'E14001264',
      'hampstead+highgate': 'E14001265',
      'harrow_east': 'E14001270',
      'harrow_west': 'E14001271',
      'hayes+harlington': 'E14001276',
      'hendon': 'E14001279',
      'holborn+st_pancras': 'E14001290',
      'hornchurch+upminster': 'E14001292',
      'hornsey+friern_barnet': 'E14001293',
      'ilford_north': 'E14001300',
      'ilford_south': 'E14001301',
      'islington_north': 'E14001305',
      'islington_south+finsbury': 'E14001306',
      'kensington+bayswater': 'E14001310',
      'kingston+surbiton': 'E14001312',
      'lewisham_east': 'E14001331',
      'lewisham_north': 'E14001332',
      'lewisham+west+east_dulwich': 'E14001333',
      'leyton+wanstead': 'E14001334',
      'mitcham+morden': 'E14001371',
      'old_bexley+sidcup': 'E14001414',
      'orpington': 'E14001417',
      'peckham': 'E14001421',
      'poplar+limehouse': 'E14001430',
      'putney': 'E14001434',
      'queen\'s_park+maida_vale': 'E14001435',
      'richmond_park': 'E14001445',
      'richmond park': 'E14001445',
      'romford': 'E14001448',
      'ruislip+northwood+pinner': 'E14001454',
      'southgate+wood_green': 'E14001503',
      'stratford+bow': 'E14001525',
      'streatham+croydon_north': 'E14001527',
      'sutton+cheam': 'E14001534',
      'tooting': 'E14001550',
      'tottenham': 'E14001553',
      'twickenham': 'E14001556',
      'uxbridge+south_ruislip': 'E14001558',
      'vauxhall+camberwell_green': 'E14001559',
      'walthamstow': 'E14001563',
      'west_ham+beckton': 'E14001576',
      'wimbledon': 'E14001586'
    };

    const gssCode = gssMapping[constituencyName];
    if (!gssCode) {
      console.warn(`No GSS code found for constituency: ${constituencyName}`);
      return `/${quality === 'hq' ? 'HQ-images' : 'LQ-images'}/${constituencyName}.webp`; // fallback to old path
    }

    // Convert constituency name to underscore format for new naming convention
    const underscoreName = constituencyName.replace(/[+']/g, '_').toLowerCase();
    return `/${quality === 'hq' ? 'HQ-images' : 'LQ-images'}/${gssCode}_${underscoreName}_${quality}.webp`;
  };

  // All 75 London neighborhoods - now using GSS codes
  const allImages = [
    'barking', 'battersea', 'beckenham+penge', 'bermondsey+old_southwark',
    'bethnal_green+stepney', 'bexleyheath+crayford', 'brent_east', 'brent_west',
    'brentford+isleworth', 'bromley+biggin_hill', 'carshalton+wallington', 'chelsea+fulham',
    'chingford+woodford_green', 'chipping_barnet', 'cities_of_london_and_westminster', 'clapham+brixton_hill',
    'croydon_east', 'croydon_south', 'croydon_west', 'dagenham+rainham',
    'dulwich+west_norwood', 'ealing_central+acton', 'ealing_north', 'ealing_southall',
    'east_ham', 'edmonton+winchmore_hill', 'eltham+chislehurst', 'enfield_north',
    'erith+thamesmead', 'feltham+heston', 'finchley+golders_green', 'greenwich+woolwich',
    'hackney_north+stoke_newington', 'hackney_south+shoreditch', 'hammersmith+chiswick', 'hampstead+highgate',
    'harrow_east', 'harrow_west', 'hayes+harlington', 'hendon',
    'holborn+st_pancras', 'hornchurch+upminster', 'hornsey+friern_barnet', 'ilford_north',
    'ilford_south', 'islington_north', 'islington_south+finsbury', 'kensington+bayswater',
    'kingston+surbiton', 'lewisham_east', 'lewisham_north', 'lewisham+west+east_dulwich',
    'leyton+wanstead', 'mitcham+morden', 'old_bexley+sidcup', 'orpington',
    'peckham', 'poplar+limehouse', 'putney', 'queen\'s_park+maida_vale',
    'richmond_park', 'romford', 'ruislip+northwood+pinner', 'southgate+wood_green',
    'stratford+bow', 'streatham+croydon_north', 'sutton+cheam', 'tooting',
    'tottenham', 'twickenham', 'uxbridge+south_ruislip', 'vauxhall+camberwell_green',
    'walthamstow', 'west_ham+beckton', 'wimbledon'
  ];

  useEffect(() => {
    const wrapper = pillWrapperRef.current;
    const backgroundPill = backgroundPillRef.current;
    if (!wrapper || !backgroundPill) return;

    // Figma-exact widths for each nav pill
    const pillWidths: { [key: string]: number } = {
      'Search': 103,
      'Saved': 97,
      'History': 106,
      'Compare': 120,
      'Reports': 110
    };

    // Function to position background pill behind active pill (Search)
    const setActivePosition = () => {
      const activePill = wrapper.querySelector('.nav-pill.active') as HTMLElement;
      if (activePill) {
        const { left } = activePill.getBoundingClientRect();
        const wrapperLeft = wrapper.getBoundingClientRect().left;
        const pillText = activePill.querySelector('.label-medium')?.textContent || '';
        const designWidth = pillWidths[pillText] || activePill.getBoundingClientRect().width;
        const pillPosition = left - wrapperLeft;

        backgroundPill.style.width = `${designWidth}px`;
        backgroundPill.style.transform = `translateX(${pillPosition}px)`;
        backgroundPill.style.opacity = '1';
      }
    };

    // Initialize background pill behind active pill
    setActivePosition();

    const handlePillHover = (e: Event) => {
      const pill = e.currentTarget as HTMLElement;
      const { left } = pill.getBoundingClientRect();
      const wrapperLeft = wrapper.getBoundingClientRect().left;

      // Get the pill text to determine width
      const pillText = pill.querySelector('.label-medium')?.textContent || '';
      const designWidth = pillWidths[pillText] || pill.getBoundingClientRect().width;

      // Position exactly behind the nav pill
      const pillPosition = left - wrapperLeft;

      // Show and position the pill with exact Figma width
      backgroundPill.style.width = `${designWidth}px`;
      backgroundPill.style.transform = `translateX(${pillPosition}px)`;
      backgroundPill.style.opacity = '1';
    };

    const handlePillLeave = (e: Event) => {
      const relatedTarget = (e as MouseEvent).relatedTarget as Element;
      // Only return to active position if we're not entering another pill
      if (!relatedTarget?.closest('.nav-pill')) {
        setActivePosition();
      }
    };

    // Listen for hover on each pill
    const pills = wrapper.querySelectorAll('.nav-pill');
    pills.forEach(pill => {
      pill.addEventListener('mouseenter', handlePillHover);
      pill.addEventListener('mouseleave', handlePillLeave);
    });

    return () => {
      pills.forEach(pill => {
        pill.removeEventListener('mouseenter', handlePillHover);
        pill.removeEventListener('mouseleave', handlePillLeave);
      });
    };
  }, []);

  // Initialize shuffled images and prefetch queue
  useEffect(() => {
    // Create shuffled array for better randomness
    const shuffled = [...allImages].sort(() => Math.random() - 0.5);
    setShuffledImages(shuffled);
    
    // Also preload the current display images so first hover is instant
    const currentDisplayImages = ['leyton+wanstead', 'bethnal_green+stepney', 'kensington+bayswater'];
    
    // Prefetch first 3 shuffled images + current display images
    const initialPrefetch = shuffled.slice(0, 3);
    setPrefetchedImages(initialPrefetch);
    setCurrentImageIndex(3); // Next index to use from shuffled array
    
    // Actually preload the shuffled images
    initialPrefetch.forEach(imageName => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, 'lq');
    });
    
    // Also preload current display images for instant first hover
    currentDisplayImages.forEach(imageName => {
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(imageName, 'lq');
    });
  }, []);

  const handleMiniHover = (e: React.MouseEvent) => {
    // Don't do anything if no prefetched images available yet
    if (prefetchedImages.length === 0) return;
    
    const img = e.currentTarget.querySelector('img') as HTMLImageElement;
    
    if (img) {
      // Use the first prefetched image (guaranteed to be loaded)
      const nextImage = prefetchedImages[0];
      img.src = getImagePath(nextImage, 'lq');
      
      // Remove used image from prefetch queue
      const remainingPrefetched = prefetchedImages.slice(1);
      
      // Add new image to prefetch queue (loop back to start if we've used all)
      let nextIndex = currentImageIndex;
      if (nextIndex >= shuffledImages.length) {
        // We've used all images, loop back to the beginning
        nextIndex = 0;
      }
      
      const newImageToPrefetch = shuffledImages[nextIndex];
      
      // Preload the new image
      const preloadImg = new window.Image();
      preloadImg.src = getImagePath(newImageToPrefetch, 'lq');
      
      // Update state
      setPrefetchedImages([...remainingPrefetched, newImageToPrefetch]);
      setCurrentImageIndex(nextIndex + 1);
    }
  };

  const handleClearSearch = (e: React.MouseEvent) => {
    e.preventDefault();
    if (searchInputRef.current) {
      searchInputRef.current.value = '';
      setIsTyping(false);
      setIsClearing(true);
      
      // Reset placeholder typing
      setPlaceholderText('');
      setPlaceholderIndex(0);
      setIsPlaceholderTyping(true);
      
      // Clear clearing state after animation
      setTimeout(() => {
        setIsClearing(false);
        setIsTyping(false); // Reset typing state when cleared
      }, 400); // Match animation duration
    }
  };

  const handleSubmitSearch = async () => {
    const searchText = searchInputRef.current?.value || '';
    
    if (!searchText.trim()) return;
    
    // Start loading state
    setIsSearchLoading(true);
    setShowResults(false);
    
    // Start card shuffling animation
    setIsCardShuffling(true);
    setLoadingTextIndex(0);
    setLoadingTextOpacity(0);
    setLoadingTextTransform('translateY(6px)');
    
    // Generate new random shuffle images
    setShuffleImages(getRandomShuffleImages());
    
    console.log('Sending search request with text:', searchText);
    console.log('Request URL:', '/api/search');
    console.log('Request payload:', { userQuery: searchText });
    
    try {
      // Use Next.js proxy route to avoid routing issues
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userQuery: searchText })
      });
      
          if (!response.ok) {
      // Try to get the error response body to see what the backend is sending
      try {
        const errorData = await response.text();
        console.log('Backend error response:', errorData);
        throw new Error(`HTTP error! status: ${response.status} - Backend says: ${errorData}`);
      } catch (parseError) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }
    
                  const data = await response.json();
        console.log('Search response:', data);
        
        // Process the backend response
        const processedResults = processSearchResults(data);
        setSearchResults(processedResults);
        setShowResults(true);
        setIsSearchLoading(false);
        setIsCardShuffling(false);
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const placeholderExamples = [
    "I'm looking for a detached house somewhere leafy and quiet. I'd like the crime levels to be super low and to be within 1 hour of a major airport. Our budget is about £400k, but could stretch to £450k for the perfect area.",
    "I need somewhere with excellent schools and good transport links to central London. Air quality is really important to us, and we'd prefer an area that feels safe for evening walks.",
    "I travel frequently for work so need to be within reasonable distance of an airport. Also looking for good broadband speeds and green space for weekend runs. Crime levels should be low."
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setIsTyping(e.target.value.trim() !== '');
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
    setWasInterrupted(true); // Mark that we interrupted the current placeholder
  };

  const handleInputBlur = () => {
    setIsInputFocused(false);
    
    // If user clicked out with no text, start the next placeholder in queue
    if (searchInputRef.current && searchInputRef.current.value.trim() === '') {
      setPlaceholderText('');
      setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
      setIsPlaceholderTyping(true);
      setWasInterrupted(false);
    }
  };

  const loadingTexts = [
    "Calibrating recommendations...",
    "Mapping destinations...",
    "Ranking locations..."
  ];

  // Random LQ images for card shuffle - now using constituency names that getImagePath will convert
  const allLQImageNames = [
    'barking', 'battersea', 'beckenham+penge', 'bermondsey+old_southwark',
    'bethnal_green+stepney', 'bexleyheath+crayford', 'brent_east', 'brent_west',
    'brentford+isleworth', 'bromley+biggin_hill', 'carshalton+wallington', 'chelsea+fulham',
    'chingford+woodford_green', 'chipping_barnet', 'cities_of_london_and_westminster', 'clapham+brixton_hill',
    'croydon_east', 'croydon_south', 'croydon_west', 'dagenham+rainham',
    'dulwich+west_norwood', 'ealing_central+acton', 'ealing_north', 'ealing_southall',
    'east_ham', 'edmonton+winchmore_hill', 'eltham+chislehurst', 'enfield_north',
    'erith+thamesmead', 'feltham+heston', 'finchley+golders_green', 'greenwich+woolwich',
    'hackney_north+stoke_newington', 'hackney_south+shoreditch', 'hammersmith+chiswick', 'hampstead+highgate',
    'harrow_east', 'harrow_west', 'hayes+harlington', 'hendon',
    'holborn+st_pancras', 'hornchurch+upminster', 'hornsey+friern_barnet', 'ilford_north',
    'ilford_south', 'islington_north', 'islington_south+finsbury', 'kensington+bayswater',
    'kingston+surbiton', 'lewisham_east', 'lewisham_north', 'lewisham+west+east_dulwich',
    'leyton+wanstead', 'mitcham+morden', 'old_bexley+sidcup', 'orpington',
    'peckham', 'poplar+limehouse', 'putney', 'queen\'s_park+maida_vale',
    'richmond_park', 'romford', 'ruislip+northwood+pinner', 'southgate+wood_green',
    'stratford+bow', 'streatham+croydon_north', 'sutton+cheam', 'tooting',
    'tottenham', 'twickenham', 'uxbridge+south_ruislip', 'vauxhall+camberwell_green',
    'walthamstow', 'west_ham+beckton', 'wimbledon'
  ];

  const getRandomShuffleImages = () => {
    const shuffled = [...allLQImageNames].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  };

  const [shuffleImages, setShuffleImages] = useState(getRandomShuffleImages());

  const handleTestLoad = (e: React.MouseEvent) => {
    e.preventDefault();
    console.log('Test Load clicked!');
    
    // Clear any existing animations
    if (animationRef.current) {
      clearTimeout(animationRef.current);
      animationRef.current = null;
    }
    if (shuffleRef.current) {
      clearTimeout(shuffleRef.current);
      shuffleRef.current = null;
    }
    
    // Reset all states and generate new random images
    setIsLoading(true);
    setLoadingTextIndex(0);
    setLoadingTextOpacity(0);
    setLoadingTextTransform('translateY(6px)');
    setIsCardShuffling(false);
    setShuffleImages(getRandomShuffleImages());
    console.log('isLoading set to true');
    
    // After 8 seconds, start fade out
    setTimeout(() => {
      console.log('Starting fade out...');
      const loadingDiv = document.querySelector('.loading-state') as HTMLElement;
      if (loadingDiv) {
        loadingDiv.style.opacity = '0';
        
        // After fade out completes, hide the element
        setTimeout(() => {
          loadingDiv.style.display = 'none';
          setIsLoading(false);
          // Clear animation refs when done
          if (animationRef.current) {
            clearTimeout(animationRef.current);
            animationRef.current = null;
          }
          if (shuffleRef.current) {
            clearTimeout(shuffleRef.current);
            shuffleRef.current = null;
          }
          console.log('Loading state hidden');
        }, 200);
      }
    }, 8000);
  };

  // Typing animation effect
  useEffect(() => {
    if (!isPlaceholderTyping || isInputFocused) return;

    const currentExample = placeholderExamples[placeholderIndex];
    let charIndex = 0;

    const typeInterval = setInterval(() => {
      if (charIndex < currentExample.length) {
        setPlaceholderText(currentExample.slice(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typeInterval);
        
        // Wait 1.5s, then fade out
        setTimeout(() => {
          setIsPlaceholderTyping(false);
          
          // Fade out animation (0.2s)
          setTimeout(() => {
            setPlaceholderText('');
            setPlaceholderIndex((prev) => (prev + 1) % placeholderExamples.length);
            setIsPlaceholderTyping(true);
          }, 200);
        }, 1500);
      }
    }, 35); // Faster typing pace

    return () => clearInterval(typeInterval);
  }, [placeholderIndex, isPlaceholderTyping, isInputFocused]);

  // Loading text animation effect
  useEffect(() => {
    if (!isLoading) return;

    const animateText = () => {
      // Start with slide up and fade in
      setLoadingTextOpacity(1);
      setLoadingTextTransform('translateY(0px)');
      
      // After 2s, fade out and slide up
      const fadeOutTimeout = setTimeout(() => {
        setLoadingTextOpacity(0);
        setLoadingTextTransform('translateY(-6px)');
        
        // After fade out, prepare next text
        const nextTextTimeout = setTimeout(() => {
          setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
          setLoadingTextTransform('translateY(6px)');
          
          // Start next animation cycle
          animationRef.current = setTimeout(animateText, 50);
        }, 150);
        
        // Store timeout for cleanup
        animationRef.current = nextTextTimeout;
      }, 2000);
      
      // Store timeout for cleanup
      animationRef.current = fadeOutTimeout;
    };

    // Start the animation cycle
    animationRef.current = setTimeout(animateText, 500);

    return () => {
      // Cleanup animation on unmount or when isLoading changes
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isLoading, loadingTexts.length]);

  // Card shuffle animation effect
  useEffect(() => {
    if (!isLoading) return;

    const startShuffle = () => {
      setIsCardShuffling(true);
      
      // Toggle shuffle state every 3 seconds
      shuffleRef.current = setTimeout(() => {
        setIsCardShuffling(false);
        
        // Start next shuffle cycle
        shuffleRef.current = setTimeout(startShuffle, 100); // Brief pause before next shuffle
      }, 3000); // Shuffle duration
    };

    // Start the shuffle cycle
    shuffleRef.current = setTimeout(startShuffle, 500); // Start after 500ms

    return () => {
      // Cleanup shuffle animation on unmount or when isLoading changes
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
    };
  }, [isLoading]);

  // Search loading text animation effect (copied from test load)
  useEffect(() => {
    if (!isSearchLoading) return;

    const animateText = () => {
      // Start with slide up and fade in
      setLoadingTextOpacity(1);
      setLoadingTextTransform('translateY(0px)');
      
      // After 2s, fade out and slide up
      const fadeOutTimeout = setTimeout(() => {
        setLoadingTextOpacity(0);
        setLoadingTextTransform('translateY(-6px)');
        
        // After fade out, prepare next text
        const nextTextTimeout = setTimeout(() => {
          setLoadingTextIndex((prev) => (prev + 1) % loadingTexts.length);
          setLoadingTextTransform('translateY(6px)');
          
          // Start next animation cycle
          animationRef.current = setTimeout(animateText, 50);
        }, 150);
        
        // Store timeout for cleanup
        animationRef.current = nextTextTimeout;
      }, 2000);
      
      // Store timeout for cleanup
      animationRef.current = fadeOutTimeout;
    };

    // Start the animation cycle
    animationRef.current = setTimeout(animateText, 500);

    return () => {
      // Cleanup animation on unmount or when isSearchLoading changes
      if (animationRef.current) {
        clearTimeout(animationRef.current);
        animationRef.current = null;
      }
    };
  }, [isSearchLoading, loadingTexts.length]);

  // Search card shuffle animation effect (copied from test load)
  useEffect(() => {
    if (!isSearchLoading) return;

    const startShuffle = () => {
      setIsCardShuffling(true);
      
      // Toggle shuffle state every 3 seconds
      shuffleRef.current = setTimeout(() => {
        setIsCardShuffling(false);
        
        // Start next shuffle cycle
        shuffleRef.current = setTimeout(startShuffle, 100); // Brief pause before next shuffle
      }, 3000); // Shuffle duration
    };

    // Start the shuffle cycle
    shuffleRef.current = setTimeout(startShuffle, 500); // Start after 500ms

    return () => {
      // Cleanup shuffle animation on unmount or when isSearchLoading changes
      if (shuffleRef.current) {
        clearTimeout(shuffleRef.current);
        shuffleRef.current = null;
      }
    };
  }, [isSearchLoading]);

    return (
    <>
                {/* Test Load State */}
          {isLoading && (
            <div className="loading-state">
              <div className="loading-content">
                {/* Card Shuffle Section */}
                <div className="card-shuffle-wrapper">
                  <ul className={`card-shuffle-list ${isCardShuffling ? 'is-shuffling' : ''}`}>
                    {[0, 1, 2].map((cardIndex, index) => (
                      <li 
                        key={cardIndex} 
                        className="card-shuffle-item" 
                        data-card={index}
                      >
                        <div className="card-shuffle">
                          <img 
                            src={getImagePath(shuffleImages[cardIndex], 'lq')} 
                            alt={`Card ${cardIndex}`}
                            className="card-shuffle-image"
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                
                {/* Loading Text Section */}
                <div className="loading-text-wrap">
                  <div 
                    className="loading-text body-medium"
                    style={{
                      opacity: loadingTextOpacity,
                      transform: loadingTextTransform,
                      transition: 'opacity 150ms ease, transform 300ms cubic-bezier(0.6, 0.6, 0, 1)',
                      color: 'var(--neutral-400)'
                    }}
                  >
                    {loadingTexts[loadingTextIndex] ? loadingTexts[loadingTextIndex] : ''}
                  </div>
                </div>
              </div>
            </div>
          )}
      
      {/* Loading Screen */}
      <div className="loader">
          <div className="loader-content">
          <div className="loader-container">
            <div className="loader-card loader-card-1">
              <img src="/loader/load1.png" alt="Card 1" />
            </div>
            <div className="loader-card loader-card-2">
              <img src="/loader/load2.png" alt="Card 2" />
            </div>
            <div className="loader-card-3-wrapper">
              <div className="loader-card loader-card-3">
                <img src="/loader/load3.png" alt="Card 3" />
              </div>
              <div className="loader-card-3-back">
                <img src="/loader/load-logo.svg" alt="HomeDive Logo" />
              </div>
            </div>
            <div className="loader-card loader-card-4">
              <img src="/loader/load4.png" alt="Card 4" />
            </div>
            <div className="loader-card loader-card-5">
              <img src="/loader/load5.png" alt="Card 5" />
            </div>
          </div>
          <div className="loader-text label-small">Because a Home is more than a house.</div>
        </div>
        <div className="loader-bottom-text label-medium">HomeDive.</div>
      </div>
      
      <div className="page-wrapper">
      <nav className="nav">
        <div className="nav-container">
          <div className="nav-pill-wrapper" ref={pillWrapperRef}>
            <Link href="#" className="nav-pill active">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="nav-icon">
                <path d="M20.25 20.25L16.1265 16.1265M16.1265 16.1265C17.4385 14.8145 18.25 13.002 18.25 11C18.25 6.99594 15.0041 3.75 11 3.75C6.99594 3.75 3.75 6.99594 3.75 11C3.75 15.0041 6.99594 18.25 11 18.25C13.002 18.25 14.8145 17.4385 16.1265 16.1265Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="label-medium">
                Search
              </span>
            </Link>
            <Link href="#" className="nav-pill">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="nav-icon">
                <path d="M12 5.57193C18.3331 -0.86765 29.1898 11.0916 12 20.75C-5.18982 11.0916 5.66687 -0.867651 12 5.57193Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
              </svg>
              <span className="label-medium">
                Saved
              </span>
            </Link>
            <Link href="#" className="nav-pill">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="nav-icon">
                <path d="M3.875 12.5C3.875 14.2059 4.38085 15.8734 5.32857 17.2918C6.2763 18.7102 7.62334 19.8157 9.19936 20.4685C10.7754 21.1213 12.5096 21.2921 14.1827 20.9593C15.8557 20.6265 17.3926 19.805 18.5988 18.5988C19.805 17.3926 20.6265 15.8557 20.9593 14.1827C21.2921 12.5096 21.1213 10.7754 20.4685 9.19936C19.8157 7.62334 18.7102 6.2763 17.2918 5.32857C15.8734 4.38085 14.2059 3.875 12.5 3.875C10.0888 3.88407 7.77443 4.82492 6.04083 6.50083L3.875 8.66667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M3.875 3.875V8.66667H8.66667" stroke="currentColor" strokeWidth="1.4375" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M12.5 7.70837V12.5L16.3333 14.4167" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="label-medium">
                History
              </span>
            </Link>
            <Link href="#" className="nav-pill">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="nav-icon">
                <path d="M11.9999 16.25V20.25M11.9999 16.25H6.03623C5.38639 16.25 4.77705 15.9343 4.4023 15.4034L2.81406 13.1534C2.32598 12.4619 2.32598 11.5381 2.81406 10.8466L4.4023 8.59663C4.77705 8.06573 5.38639 7.75 6.03623 7.75H10.9999C11.5522 7.75 11.9999 8.19772 11.9999 8.75V16.25ZM12.9999 3.75H17.9636C18.6135 3.75 19.2228 4.06573 19.5975 4.59663L21.1858 6.84663C21.6739 7.53809 21.6739 8.46191 21.1858 9.15337L19.5975 11.4034C19.2228 11.9343 18.6135 12.25 17.9636 12.25H12.9999C12.4476 12.25 11.9999 11.8023 11.9999 11.25V4.75C11.9999 4.19772 12.4476 3.75 12.9999 3.75Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="label-medium">
                Compare
              </span>
            </Link>
            <Link href="#" className="nav-pill">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="nav-icon">
                <path d="M13.3358 3.33579L13.8661 2.80546L13.8661 2.80546L13.3358 3.33579ZM18.6642 8.66421L19.1945 8.13388L19.1945 8.13388L18.6642 8.66421ZM7.75 17.25C7.75 17.6642 8.08579 18 8.5 18C8.91421 18 9.25 17.6642 9.25 17.25H8.5H7.75ZM9.25 15.75C9.25 15.3358 8.91421 15 8.5 15C8.08579 15 7.75 15.3358 7.75 15.75H8.5H9.25ZM11.25 17.25C11.25 17.6642 11.5858 18 12 18C12.4142 18 12.75 17.6642 12.75 17.25H12H11.25ZM12.75 12.75C12.75 12.3358 12.4142 12 12 12C11.5858 12 11.25 12.3358 11.25 12.75H12H12.75ZM14.75 17.25C14.75 17.6642 15.0858 18 15.5 18C15.9142 18 16.25 17.6642 16.25 17.25H15.5H14.75ZM16.25 14.75C16.25 14.3358 15.9142 14 15.5 14C15.0858 14 14.75 14.3358 14.75 14.75H15.5H16.25ZM7.75 2.75V3.5H11.9216V2.75V2H7.75V2.75ZM19.25 10.0784H18.5V18.25H19.25H20V10.0784H19.25ZM13.3358 3.33579L12.8055 3.86612L18.1339 9.19454L18.6642 8.66421L19.1945 8.13388L13.8661 2.80546L13.3358 3.33579ZM4.75 18.25H5.5V5.75H4.75H4V18.25H4.75ZM16.25 21.25V20.5H7.75V21.25V22H16.25V21.25ZM4.75 18.25H4C4 20.3211 5.67893 22 7.75 22V21.25V20.5C6.50736 20.5 5.5 19.4926 5.5 18.25H4.75ZM19.25 10.0784H20C20 9.34908 19.7103 8.64961 19.1945 8.13388L18.6642 8.66421L18.1339 9.19454C18.3683 9.42896 18.5 9.74691 18.5 10.0784H19.25ZM11.9216 2.75V3.5C12.2531 3.5 12.571 3.6317 12.8055 3.86612L13.3358 3.33579L13.8661 2.80546C13.3504 2.28973 12.6509 2 11.9216 2V2.75ZM19.25 18.25H18.5C18.5 19.4926 17.4926 20.5 16.25 20.5V21.25V22C18.3211 22 20 20.3211 20 18.25H19.25ZM7.75 2.75V2C5.67893 2 4 3.67893 4 5.75H4.75H5.5C5.5 4.50736 6.50736 3.5 7.75 3.5V2.75ZM12.75 3.25H12V7.25H12.75H13.5V3.25H12.75ZM14.75 9.25V10H18.75V9.25V8.5H14.75V9.25ZM12.75 7.25H12C12 8.76878 13.2312 10 14.75 10V9.25V8.5C14.0596 8.5 13.5 7.94036 13.5 7.25H12.75ZM8.5 17.25H9.25V15.75H8.5H7.75V17.25H8.5ZM12 17.25H12.75V12.75H12H11.25V17.25H12ZM15.5 17.25H16.25V14.75H15.5H14.75V17.25H15.5Z" fill="currentColor"/>
              </svg>
              <span className="label-medium">
                Reports
              </span>
            </Link>
            <div className="background-pill" ref={backgroundPillRef} />
          </div>
          <div className="nav-flex">
            <Link href="/" className="nav-logo-link">
              <Image
                src="/logo/wordmark.svg"
                alt="HomeDive"
                width={160.44}
                height={40}
                className="nav-logo-img"
                priority
              />
            </Link>
            <div className="flex-h-12">
                              <Link href="#" className="profile-dropdown-link">
                  <div className="profile-mask" />
                  <Image
                    src="/profile/profile-placeholder.png"
                    alt="Profile"
                    width={40}
                    height={40}
                    className="profile-img"
                    quality={95}
                  />
                </Link>
              <Link href="#" className="nav-menu-link">
                <Image
                  src="/logo/icons/burger.svg"
                  alt="Menu"
                  width={24}
                  height={24}
                  className="burger-svg"
                />
              </Link>
            </div>
          </div>
        </div>
      </nav>
      
      <section className="section">
        <div className="container flex-v-24">
          <div className="flex-v-16 width-504">
            <div className="minis">
              <div className="mini-wrapper centre" onMouseEnter={handleMiniHover}>
                <img src={getImagePath('leyton+wanstead', 'lq')} alt="Mini Card" />
              </div>
              <div className="mini-wrapper left" onMouseEnter={handleMiniHover}>
                <img src={getImagePath('bethnal_green+stepney', 'lq')} alt="Mini Card Left" />
              </div>
              <div className="mini-wrapper right" onMouseEnter={handleMiniHover}>
                <img src={getImagePath('kensington+bayswater', 'lq')} alt="Mini Card Right" />
              </div>
            </div>
            <div className="flex-v-8">
              <h1 className="display-large text-center" style={{color: 'var(--neutral-950)'}}>
                Find your perfect<br />
                London neighbourhood
              </h1>
              <h2 className="body-large text-center" style={{color: 'var(--neutral-600)'}}>
                Tell us what matters to you. Our AI analyses over six million hyperlocal data points to match you to the right area.
              </h2>
            </div>
          </div>
          <div className="flex-v-36">
            <div className="flex-h-16">
              <div className="hero-badge">
                <div className="hero-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M3.125 15.2083H6.04167M3.125 9.99996H7.70833M3.125 4.79163H16.875M14.1667 8.74996L15.4167 11.25L17.9167 12.5L15.4167 13.75L14.1667 16.25L12.9167 13.75L10.4167 12.5L12.9167 11.25L14.1667 8.74996Z" stroke="#6D6D6D" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span className="label-small" style={{color: 'var(--neutral-800)'}}>
                  Custom AI Model
                </span>
              </div>
              <div className="hero-badge">
                <div className="hero-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M16.0515 3.125V6.45833H12.7182M3.95833 16.875V13.5417H7.29167M3.17819 10.8594C3.14308 10.5778 3.125 10.291 3.125 10C3.125 6.20304 6.20304 3.125 10 3.125C12.2305 3.125 14.2593 4.18719 15.5268 5.83333M16.8218 9.14062C16.8569 9.42215 16.875 9.70896 16.875 10C16.875 13.797 13.797 16.875 10 16.875C7.76951 16.875 5.74073 15.8128 4.4732 14.1667" stroke="#6D6D6D" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span className="label-small" style={{color: 'var(--neutral-800)'}}>
                  Regularly Updated
                </span>
              </div>
              <div className="hero-badge">
                <div className="hero-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M11.0417 11.1207C10.7063 11.0687 10.3587 11.0416 10.0001 11.0416C7.51802 11.0416 5.56201 12.3365 4.52786 14.26C3.83027 15.5575 5.02297 16.875 6.49611 16.875H10.217M15.0001 17.7314C15.2258 17.7314 17.7084 16.4525 17.7084 14.7222C17.7084 13.5185 16.9561 12.9166 16.2038 12.9166C15.4515 12.9166 15.0001 13.368 15.0001 13.368C15.0001 13.368 14.5487 12.9166 13.7964 12.9166C13.044 12.9166 12.2917 13.5185 12.2917 14.7222C12.2917 16.4525 14.7744 17.7314 15.0001 17.7314ZM13.1251 5.41663C13.1251 7.14252 11.726 8.54163 10.0001 8.54163C8.27417 8.54163 6.87506 7.14252 6.87506 5.41663C6.87506 3.69074 8.27417 2.29163 10.0001 2.29163C11.726 2.29163 13.1251 3.69074 13.1251 5.41663Z" stroke="#6D6D6D" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <span className="label-small" style={{color: 'var(--neutral-800)'}}>
                  Personalised Results
                </span>
              </div>
            </div>
            <div className="search-wrapper">
              <div className="search-container">
                <textarea 
                  ref={searchInputRef}
                  className={`search-input ${isClearing ? 'clearing' : ''} ${isInputFocused ? 'focused' : ''}`}
                  rows={4}
                  onChange={handleInputChange}
                  onFocus={handleInputFocus}
                  onBlur={handleInputBlur}
                  placeholder={placeholderText}
                />
                <div className="search-bottom">
                  <div className="clear-search-button body-x-small" onClick={handleClearSearch}>
                    Clear Search
                  </div>
                  <div className={`submit-search-button ${isTyping ? 'active' : ''}`} onClick={handleSubmitSearch}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 6.66663L7.99999 2.66663M7.99999 2.66663L12 6.66663M7.99999 2.66663V13.3333" stroke="white" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                </div>
              </div>
              <div className="search-disclaimer body-x-small">
                Smart recommendations, human decisions. Visit areas to confirm they&apos;re right for you.
              </div>
            </div>
          </div>
        </div>
      </section>
      
      {/* Search Loading State */}
      {isSearchLoading && (
        <div className="search-loading-overlay">
          <div className="loading-content">
            {/* Card Shuffle Section */}
            <div className="card-shuffle-wrapper">
              <ul className={`card-shuffle-list ${isCardShuffling ? 'is-shuffling' : ''}`}>
                {[0, 1, 2].map((cardIndex, index) => (
                  <li 
                    key={cardIndex} 
                    className="card-shuffle-item" 
                    data-card={index}
                  >
                    <div className="card-shuffle">
                      <img 
                        src={getImagePath(shuffleImages[cardIndex], 'lq')} 
                        alt={`Card ${cardIndex}`}
                        className="card-shuffle-image"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            
            {/* Loading Text Section */}
            <div className="loading-text-wrap">
              <div 
                className="loading-text body-medium"
                style={{
                  opacity: loadingTextOpacity,
                  transform: loadingTextTransform,
                  transition: 'opacity 150ms ease, transform 300ms cubic-bezier(0.6, 0.6, 0, 1)',
                  color: 'var(--neutral-400)'
                }}
              >
                {loadingTexts[loadingTextIndex] ? loadingTexts[loadingTextIndex] : ''}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Search Results */}
      {showResults && searchResults.length > 0 && (
        <div className="search-results-container">
          {searchResults.map((result, index) => (
            <div key={index} className="result-div-wrapper">
              <div className="result-div-lhs">
                <div className="flex-v-4 lhs">
                  <div className="constituency-name display-small">{result.displayName}</div>
                  <div className="constituency-description body-medium">
                    This constituency is a vibrant and well-connected constituency, known for its riverside charm, thriving local communities, and proximity to central London and many other parts of the city.
                  </div>
                </div>
                <div className="flex-v-16 lhs">
                  <div className="flex-h-16 lhs">
                    {result.features.slice(0, 2).map((feature: any, featureIndex: number) => (
                      <div key={featureIndex} className="result-data-flex">
                        <div className="result-icon-pill">
                          <div className="feature-icon">
                            {getFeatureIcon(feature.name)}
                          </div>
                          <div className="feature-name label-small">{feature.displayName}</div>
                        </div>
                        <div className="result-answer">
                          <div className="feature-score label-small">{feature.displayValue}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex-h-16 lhs">
                    {result.features.slice(2, 4).map((feature: any, featureIndex: number) => (
                      <div key={featureIndex + 2} className="result-data-flex">
                        <div className="result-icon-pill">
                          <div className="feature-icon">
                            {getFeatureIcon(feature.name)}
                          </div>
                          <div className="feature-name label-small">{feature.displayName}</div>
                        </div>
                        <div className="result-answer">
                          <div className="feature-score label-small">{feature.displayValue}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="result-image-div">
                <div className="result-image" style={{backgroundImage: `url(${getImagePath(result.constituencyName, 'hq')})`}}></div>
                <button 
                  className="saved-button"
                  onClick={() => toggleSaved(result.constituencyName)}
                >
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16 7.42924C24.4441 -1.15687 38.9197 14.7888 16 27.6667C-6.9198 14.7888 7.55578 -1.15687 16 7.42924Z" stroke="white" strokeWidth="2" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    </>
  
  );
}
