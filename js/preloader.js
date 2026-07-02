// Preloader Animation using Paper.js & GSAP
document.addEventListener("DOMContentLoaded", () => {
    // Setup Paper.js
    const canvas = document.getElementById("preloader-canvas");
    paper.setup(canvas);
    
    const view = paper.view;
    const project = paper.project;
    
    // Spring physics configuration
    const springK = 0.15; // Stiffness
    const damping = 0.82; // Damping/friction
    const repelRadius = 75; // Distance at which mouse starts repelling
    const repelStrength = 18; // Max repulsion force
    
    let mousePos = new paper.Point(-1000, -1000);
    let paperGratefulGroup, paperAvalGroup;
    let interactivePoints = [];
    let isDrawingComplete = false;
    
    // Scale and center a group in the canvas
    function fitAndCenter(group) {
        group.pivot = group.bounds.center;
        group.position = view.center;
        
        // Scale factor based on canvas size
        const scaleFactor = Math.min(
            (view.size.width * 0.7) / group.bounds.width,
            (view.size.height * 0.5) / group.bounds.height,
            1.2 // Max scale
        );
        group.scale(scaleFactor);
    }
    
    // Extract paths and build Paper.js items
    function importSvgPath(svgId, strokeColor) {
        const svgElement = document.getElementById(svgId);
        const pathData = svgElement.querySelector("path").getAttribute("d");
        
        const pathItem = new paper.Path(pathData);
        pathItem.strokeColor = strokeColor;
        pathItem.strokeWidth = 2.5;
        pathItem.strokeCap = 'round';
        pathItem.strokeJoin = 'round';
        pathItem.fillColor = null;
        
        // Smooth path to reduce control point jaggedness and add detail segments
        pathItem.flatten(6); // Convert curves to short straight segments for fluid deformation
        
        // Setup initial dash properties for drawing animation
        const length = pathItem.length;
        pathItem.dashArray = [length, length];
        pathItem.dashOffset = length;
        
        return pathItem;
    }
    
    // Initialize Paths
    const gratefulPath = importSvgPath("svg-grateful", "#43644f"); // Sage 600
    const avalPath = importSvgPath("svg-aval", "#b28b5b"); // Sand 500
    
    gratefulPath.opacity = 1;
    avalPath.opacity = 0;
    
    paperGratefulGroup = new paper.Group([gratefulPath]);
    paperAvalGroup = new paper.Group([avalPath]);
    
    fitAndCenter(paperGratefulGroup);
    fitAndCenter(paperAvalGroup);
    
    // Map path segments to custom physics objects
    function registerInteractivePoints(pathItem) {
        pathItem.segments.forEach(segment => {
            interactivePoints.push({
                segment: segment,
                originalPoint: segment.point.clone(),
                currentPoint: segment.point.clone(),
                velocity: new paper.Point(0, 0)
            });
        });
    }
    
    registerInteractivePoints(gratefulPath);
    registerInteractivePoints(avalPath);
    
    // Track mouse coordinates
    view.on("mousemove", (event) => {
        mousePos = event.point;
    });
    
    view.on("mouseleave", () => {
        mousePos = new paper.Point(-1000, -1000);
    });
    
    // Animate points with spring physics inside Paper.js frame loop
    view.onFrame = (event) => {
        interactivePoints.forEach(p => {
            // 1. Repulsion force from mouse
            const dist = p.currentPoint.getDistance(mousePos);
            let repelForce = new paper.Point(0, 0);
            
            if (dist < repelRadius && dist > 0.1) {
                const dir = p.currentPoint.subtract(mousePos).normalize();
                const factor = (repelRadius - dist) / repelRadius;
                repelForce = dir.multiply(factor * repelStrength);
            }
            
            // 2. Spring force returning to original layout coordinates
            const restForce = p.originalPoint.subtract(p.currentPoint).multiply(springK);
            
            // 3. Update velocity and position
            p.velocity = p.velocity.add(restForce).add(repelForce).multiply(damping);
            p.currentPoint = p.currentPoint.add(p.velocity);
            
            // 4. Set the actual Paper.js segment position
            p.segment.point = p.currentPoint;
        });
    };
    
    // Adjust layout coordinates on window resize
    view.onResize = () => {
        // Redraw and re-center groups
        fitAndCenter(paperGratefulGroup);
        fitAndCenter(paperAvalGroup);
        
        // Recalculate original segment coordinates relative to scaled positions
        let i = 0;
        paperGratefulGroup.children[0].segments.forEach(seg => {
            interactivePoints[i].originalPoint = seg.point.clone();
            interactivePoints[i].currentPoint = seg.point.clone();
            interactivePoints[i].velocity = new paper.Point(0, 0);
            i++;
        });
        paperAvalGroup.children[0].segments.forEach(seg => {
            interactivePoints[i].originalPoint = seg.point.clone();
            interactivePoints[i].currentPoint = seg.point.clone();
            interactivePoints[i].velocity = new paper.Point(0, 0);
            i++;
        });
    };
    
    // Draw animations timeline
    const tl = gsap.timeline({
        onUpdate: () => {
            // Update loading bar progress
            const progressPercent = Math.round(tl.progress() * 100);
            document.getElementById("preloader-progress").style.width = `${progressPercent}%`;
        },
        onComplete: () => {
            isDrawingComplete = true;
            // Let the main script know we're ready to hide the preloader
            document.dispatchEvent(new CustomEvent("preloaderComplete"));
        }
    });
    
    // 1. Draw "Grateful"
    tl.to(gratefulPath, {
        dashOffset: 0,
        duration: 2.2,
        ease: "power2.out"
    });
    
    // 2. Short pause for user to play with "Grateful"
    tl.to({}, { duration: 0.5 });
    
    // 3. Fade out "Grateful" and fade/draw in "Aval"
    tl.to(gratefulPath, {
        opacity: 0,
        duration: 0.8,
        ease: "power2.inOut"
    });
    
    tl.to(avalPath, {
        opacity: 1,
        duration: 0.4,
        ease: "power2.inOut"
    }, "-=0.6");
    
    tl.to(avalPath, {
        dashOffset: 0,
        duration: 1.8,
        ease: "power2.out"
    }, "-=0.4");
    
    // 4. Short pause to interact with "Aval"
    tl.to({}, { duration: 0.8 });
});
