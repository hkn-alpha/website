type ReviewSession = {
  course: string;
  time: string;
  location: string;
  slidesLink?: string;
  worksheetLink?: string;
  recordingLink?: string;
  keyLink?: string;
  scribblesLink?: string;
  /**
   * If set, the key link will not be published
   * until the time and date (in CST) specified by the below.
   * You must follow JS date string format. For example,
   * to release on March 14th at 3PM central time, use the following
   * string:
   * ```
   * 2022-03-14T15:00:00-05:00
   * ```
   * (the `-05:00` indicates that CST is 5 hours behind UTC).
   *
   * *If no key release time is specified, the key will be accessible immediately*
   * *If there is no worksheet, the key will not be displayed*
   */
  keyReleaseTime?: string;
};

const timeslots = {
  A: "1:00 - 3:30PM",
  B: "3:30 - 6:00PM",
  C: "2:00 - 5:00PM"
}

const rooms = {
  1: "ECEB 1013",
  2: "ECEB 1015"
}

export const reviewSessions: Record<1 | 2 | 3, ReviewSession[]>= {
    
  // Midterm 1 review sessions
  
  1: [
    {
      course: "ECE 110",
      time: "9/20, " + timeslots["A"],
      location: rooms[1],
      // time: "TBD",
      // location: "TBD",
      slidesLink: "https://docs.google.com/presentation/d/1WTvsCjM3ZLmWROSjiXIKaMCjrihn2Jrp/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_z2a3ce09",
      scribblesLink: "https://drive.google.com/file/d/16_wEKtbcTdy56jtfMxgm8zw-3cJlQPe-/view?usp=sharing",
    },
    // {
    //   course: "ECE 120",
    //   // time: "Hosted By Class",
    //   // location: "Hosted By Class",
    //   time: "TBD",
    //   location: "TBD",
    //   // time: "9/22, 12:30-2:30PM",
    //   // location: "ECEB 1013",
    //   // worksheetLink: "https://drive.google.com/file/d/1MzlyALmrmF9-fwIr2RnWiPkjACsG0vPy/view?usp=drive_link",
    //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_u9nfhpai",
    //   // slidesLink: "https://docs.google.com/presentation/d/1thwRet9spXwhnKJMuICfc4p4Yp1Ulo-0p89rDok24G4/edit#slide=id.p",
    //   // keyLink: "https://drive.google.com/file/d/1npsnA239HdGFQji9nd8rGlpwi2spUxzW/view?usp=sharing",
    // },
    {
      course: "ECE 210",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "9/20, " + timeslots["B"],
      worksheetLink: "https://drive.google.com/file/d/1VjzulVCQOKD3HPyghAZh0qTQr6G2q67A/view?usp=sharing",
      slidesLink: "https://docs.google.com/presentation/d/1ZNkj9BHRA2T1fcJvEghvdrxWfxUJVAtG/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      keyLink: "https://drive.google.com/file/d/1Eb0kogrRIp6O_sIAOrlNiXUExENOLb1r/view?usp=sharing",
      scribblesLink: "https://drive.google.com/file/d/1GRT9uk9Ja03KjmI7fshHeMxV0_mcGBzt/view?usp=sharing",
      // location: "ECEB 1013",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_o1i61sbh"
    },
    {
      course: "ECE 220",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "9/27, " + timeslots["A"],
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_2nfceh7o",
      slidesLink: "https://docs.google.com/presentation/d/1-xBhlkA78eSVJ9DylGd29rhBBBEWHAVc/edit?usp=drive_link&ouid=114909937515227017827&rtpof=true&sd=true",
      worksheetLink: "https://drive.google.com/file/d/1X3r-DiWya_grxC-mAd0jOKzC9Kn8NV6Y/view?usp=sharing",
      scribblesLink: "https://drive.google.com/file/d/1Di2vyYQJkJxxED9kKnAyVs-Y8mlp6DOG/view?usp=sharing",
      keyLink: "https://drive.google.com/file/d/1sbIVhEBfygCSzu51sBehhGUwBsnm8RfE/view?usp=sharing"
    },
    {
      course: "ECE 310",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "9/27, " + timeslots["B"],
      // location: "ECEB 1013",
      slidesLink: "https://docs.google.com/presentation/d/1ZWYsGUlNdoQa6J2ZV6Q6EROGR6ZoSDly/edit?usp=sharing&ouid=114909937515227017827&rtpof=true&sd=true",
      keyLink: "https://drive.google.com/file/d/1D9HfGxgcOEL7jBjOyGek7puuh-LdAeCV/view?usp=sharing",
      worksheetLink: "https://drive.google.com/file/d/1zS5lYeekL36DMtABIW6tzdWsXN3edY_G/view?usp=sharing",
      scribblesLink: "https://drive.google.com/file/d/1IjxQ-LQaw_I5M-r-fhoPcKQpUJm2Kg7v/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_rm1qwkmo"
    },
    {
      course: "ECE 313",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "10/11, " + timeslots["A"],
      slidesLink: "https://docs.google.com/presentation/d/1cUuZfWjGyfpU0UTow9K2oC_LzhtGOlO_/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      // worksheetLink: "https://drive.google.com/file/d/1aTxSO4e0UuhfewCY6x9Fd6NT5rYjEsIZ/view?usp=sharing",  
      // keyLink: "https://drive.google.com/file/d/1ba02eJ-teWv_DMPFETWN_6fgCccRZcli/view?usp=sharing",
      scribblesLink: "https://drive.google.com/file/d/1DUm4iBmC9LORE3VQbyaqn5DGflOTiPcs/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_kknhl1f3"
    },
    {
      course: "ECE 329",
      // time: "TBD",
      // location: "TBD",
      location: rooms[2],
      time: "9/20, " + timeslots["A"],
      // location: "ECEB 1013",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_e89p58j3",
      slidesLink: "https://docs.google.com/presentation/d/1wg_pE8BB2IMmhAw37HS8dX8GF0R-AJyB/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      scribblesLink: "https://drive.google.com/file/d/1jktvH-_kWIYD-NCLGGV2VL34NvfPe58T/view?usp=sharing",
    },
    {
      course: "ECE 330",
      // time: "TBD",
      // location: "TBD",
      location: rooms[2],
      time: "9/27, " + timeslots["A"],
      slidesLink:"https://docs.google.com/presentation/d/14XvCOwC8nwyqQqmCyUJ6BsGh876TpvCE/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      // scribblesLink: "https://drive.google.com/file/d/1InQloKUP9GXBv8Z9HyUzugytjb2rR3RT/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_4s81hpgs",
      
    },
    {
      course: "ECE 340",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "10/11, " + timeslots["B"],
      slidesLink: "https://docs.google.com/presentation/d/1PNxVCSzaNfFp_87W6FTncQ_cdfmlclVU/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      scribblesLink: "https://drive.google.com/file/d/1BELQfN-1EbJCKdGJZm0oD4Q4q2r8jldq/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_v2w6qb3s"
    },
    {
      course: "ECE 342",
      // time: "TBD",
      // location: "TBD",
      location: rooms[2],
      time: "9/20, " + timeslots["B"],
      // time: "9/21, 12:30-2:30PM",
      // location: "ECEB 1013",
      scribblesLink: "https://drive.google.com/file/d/19AhqIDsZ1HrPSHNRWg9bS-4paVbEU63T/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_85nyahfa",
      slidesLink: "https://docs.google.com/presentation/d/1YyydPBu5BG1j07NQnoa8xAqfyMY6wGeq/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true"
    },
    // {
    //   course: "ECE 350",
    //   time: "Hosted By Class",
    //   location: "Hosted By Class",
    // },
    //{
      // course: "CS 374A (Hosted by ACM)",
      // //time: "TBD",
      // location: "TBD",
      // time: "TBD",
      //slidesLink: "https://drive.google.com/file/d/18UMLL03GSedehl7Tz7GrcIJPVtjspqtP/view?usp=sharing",
      //scribblesLink: "https://drive.google.com/file/d/1FI_7yvcbpj8u_FxzFNAJ-9649xBW-LT2/view?usp=drive_link",
      // location: "ECEB 1002",
      // recordingLink: "https://mediaspace.illinois.edu/media/t/1_qu1d7lfy",
      // slidesLink: "https://drive.google.com/file/d/162vuI5yDVvAEMmUgOwGhthXhEdILJ_Lw/view?usp=sharing",
      // scribblesLink: "https://drive.google.com/file/d/1Do5wLq4I6OiVzKQHTsEuyKDxBWdwfnwe/view?usp=sharing",
    //},
    // {
    //   course: "ECE 374B",
    //   time: "TBD",
    //   location: "TBD",
    //   // location: "ECEB 1002",
    //   // time: "2/7, " + timeslots["A"],
    //   // slidesLink: "https://docs.google.com/presentation/d/1LSeXqLaOcbbOTSMemswDt-HGzj3lqslD/edit?usp=sharing&ouid=114909937515227017827&rtpof=true&sd=true",
    //   // scribblesLink: "https://drive.google.com/file/d/1aFgMszFN9ea28noUR86RURI0rIhpy-Le/view?usp=sharing",
    //   //slidesLink: "https://drive.google.com/file/d/1tXm1lNcqi4ELQpWtfsfWXzvIRPPRW3n3/view?usp=sharing",
    //   // location: "ECEB 1002",
    //   //slidesLink: "https://drive.google.com/file/d/17L-drxEQNKRLHoSRvSBL7QIub20A1ADJ/view",
    //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_d8nj1rbe"
    // },
    // {
    //   course: "ECE 391",
    //   time: "TBD",
    //   location: "TBD (Hosted by Course Staff)",
    //   //slidesLink: "Hosted By Course Staff",
    // },
    
    // {
    //   course: "ECE 408",
    //   //time: "TBD",
    //   location: "ECEB 1002",
    //   time: "3/1, 3:00-5:30PM",
    //   // location: "ECEB 1002",
    //   //recordingLink: "https://mediaspace.illinois.edu/media/t/1_8plxq3kn",
    //   //slidesLink: "https://drive.google.com/file/d/1Odf4N4U0ZFzdI10nU8UDhnZfbXecSAph/view?usp=sharing408"
    // },
    // {
    //   course: "ECE/CS 438",
    //   //time: "TBD",
    //   location: "ECEB 1015",
    //    time: "3/8, 12:30-2:30PM",
    //   // location: "ECEB 1013",
    //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_zr2finr9",
    //   // scribblesLink: "https://academic.acm.illinois.edu/assets/cs438/fa24/mt1/pdf/ACM_438_MT1_Review_scribbles.pdf",
    // },
    // {
    //   course: "ECE 411",
    //   time: "Hosted By Class",
    //   location: "Hosted By Class",
    //   // location: "1002 (Hosted by Course Staff)",
    //   // time: "2/21, 12:30-2:30PM",
    //   // location: "ECEB 1002",
    //   //recordingLink: "https://mediaspace.illinois.edu/media/t/1_9yoy58c6",
    //   //slidesLink: "https://docs.google.com/presentation/d/1umRdm6g6jMtTdmjKkQ4TOy9RG-BespwyCiBSjszgNoM/edit?usp=sharing"
    // },
    // {
    //   //course: "ECE 484",
    //   //time: "10/4, 12:00 - 2:00PM",
    //   //location: "1013(Hosted By Course Staff)",

    // },
    // {
    //   course: "ECE 486",
    //   //time: "TBD",
    //   location: "Old Recording Provided",
    //   time: "Cancelled",
    //   // location: "ECEB 1002",
    //   recordingLink: "https://mediaspace.illinois.edu/media/t/1_yrh3la3k",
    //   slidesLink: "https://docs.google.com/presentation/d/1o6E7UCAE5esdGP7pWxJwpEOk3ecJTyvA/edit?usp=sharing&ouid=114909937515227017827&rtpof=true&sd=true"
    // },
    // {
    //   course: "ECE 489",
    //   time: "3/8, " + timeslots["B"],
    //   location: "ECEB 1015",
    //   // time: "10/13, 12:30-2:30PM",
    //   // location: "ECEB 1002",
    //   // slidesLink: "https://docs.google.com/presentation/d/1RxGG7Xf054iLV-8icGPAlUTB2qeHHKJSVdlnov44-80/edit?usp=sharing",
    //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_iz7cqfvj",
    // },
  ],

  //Midterm 2 review sessions

  2: [
    {
      course: "ECE 110",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "10/18, " + timeslots["A"],
      // time: "10/20, 3:00-5:00PM",
      // location: "ECEB 1002",
      scribblesLink: "https://drive.google.com/file/d/1R4_MmAkrdFrCDufy5l6hKf9rg63fFaxs/view?usp=sharing",
      slidesLink: "https://docs.google.com/presentation/d/10su8d0mvieO1TrY1lysmjaisZOR7ghmT/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_lq44zkih",
    },
    // {
    //   course: "ECE 120",
    //   time: "Hosted By Class",
    //   location: "Hosted By Class",
    //   // time: "10/20, 12:30-2:30PM",
    //   // location: "ECEB 1002",
    //   // slidesLink: "https://docs.google.com/presentation/d/1pj2_GGltCo2jRIzTmndIn-psupwfPDSnvmaFpNJurVk/edit?usp=sharing",
    //   // worksheetLink: "https://drive.google.com/file/d/1eF9-TfyRcv717JLg4CeDIaC1DkHCsYOe/view?usp=sharing",
    //   // keyLink: "https://drive.google.com/file/d/13BSuHFJMptg7eiuPaET7iO7c8c3ljFqY/view?usp=sharing",
    //   // recordingLink: 'https://mediaspace.illinois.edu/media/t/1_8qn9l07n'
    // },
    {
      course: "ECE 210",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "10/18, " + timeslots["B"],
      scribblesLink: "https://drive.google.com/file/d/1zxzn1HHj5mamWihNcoJJeVr3zQd_3ZU7/view?usp=sharing",
      slidesLink: "https://docs.google.com/presentation/d/1zf704H7WEg6DEMtx2v9NiCiYVQ7B1uBs/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      worksheetLink: "https://drive.google.com/file/d/1JIeyZRHfhH3mnQMe0quFUKXKj2mdzY0R/view?usp=sharing",
      keyLink: "https://drive.google.com/file/d/1tOuqhkUTmLTeop2EqUOsyQIkJN6KZMhH/view?usp=sharing",
      recordingLink: 'https://mediaspace.illinois.edu/media/t/1_e2g04pok',
    },
    {
      course: "ECE 220",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "11/1, " + timeslots["A"],
      slidesLink: "https://docs.google.com/presentation/d/1Ikh9Wv0DNbQ0D6EyIGW-DBIDtc1SlhoQ/edit?usp=sharing&ouid=114920807436269533529&rtpof=true&sd=true",
      keyLink: "https://drive.google.com/file/d/1USuqUZHC2s7_WEaAXoz9WjrWNITns3gh/view?usp=sharing",
      worksheetLink: "https://drive.google.com/file/d/165c8ideTH1Ycn_gC_b5fgGbrOlqn2iZL/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_2tev1g1f",
      scribblesLink: "https://drive.google.com/file/d/19blo3CnvaiRhE9Vm71aWSrP5vYeU6kdi/view?usp=sharing"
    },
    {
      course: "ECE 310",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "11/1, " + timeslots["B"],
      slidesLink: "https://docs.google.com/presentation/d/14hgD51Gy4sfcSuorNfkqzI_jRuzeWFWV/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_cgr2pm5i",
      keyLink: "https://drive.google.com/file/d/1R5ht6aRPcz9I3xpowzyvWwDNmkoPsFZb/view?usp=sharing",
      worksheetLink: "https://drive.google.com/file/d/1fmmxn-3y0orLsn1X-IfXrN4ic2GSFZF9/view?usp=sharing",
      scribblesLink: "https://drive.google.com/file/d/14uFiHuMCurRXGEv15FB4CL0pBCwUq30M/view?usp=sharing"
    },
    {
      course: "ECE 313",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "11/8, " + timeslots["A"],
      slidesLink: "https://docs.google.com/presentation/d/16M_uYixMyUd5jZFSLvOSP_Uu5hs9zdYh/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      // worksheetLink: "https://drive.google.com/file/d/1mBGVoN3EIE-K5ckPHjrQtdxplw1Fj0q5/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_fjpcqz56",
      keyLink: "https://drive.google.com/file/d/1OWtI_mcMXzNSR8Y16O3YyWK4ZxXsi3hG/view?usp=sharing",
      worksheetLink: "https://drive.google.com/file/d/10ksdY3uRnbHpxemixlfdGZpoAGoqcZfm/view?usp=sharing",
      scribblesLink: "https://drive.google.com/file/d/1UyxnCGyEbEwN-NbfIRd8rQi1Wa65QnN6/view?usp=sharing"
    },
    {
      course: "ECE 329",
      // time: "TBD",
      // location: "TBD",
      location: rooms[2],
      time: "10/18, " + timeslots["A"],
      // time: "10/27, 3:00-5:00PM",
      // location: "ECEB 1013",
      slidesLink: "https://docs.google.com/presentation/d/1lE38s3XO3z49Oa4zsLlbSbcY3_U4MPA5/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_4ghbjf95",
      scribblesLink: "https://drive.google.com/file/d/114rgXwsL1rQHLNVbOtIjYeOVXk53k391/view?usp=sharing",
    },
    {
      course: "ECE 330",
      // time: "TBD",
      // location: "TBD",
      location: rooms[2],
      time: "11/1, " + timeslots["A"],
      // time: "11/03, 12:30-2:30PM",
      // location: "ECEB 1013",
      slidesLink: "https://docs.google.com/presentation/d/1zYHsfNIpaztyFu4SN3rM7G7999UcFPuF/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      scribblesLink: "https://drive.google.com/file/d/1_x-lMqanxSHXMgHktiDdw0WVW8WMPtgg/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_mfalb49r",
    },
    {
      course: "ECE 340",
      time: "Check Midterm 3 section",
      location: "TBD",
      // time: "Cancelled",
      // location: "Cancelled",
      // slidesLink: "https://docs.google.com/presentation/d/16KmkLnP2_I4o7z4mVP2_t_FsfuZVe1FY/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      // scribblesLink: "https://drive.google.com/file/d/11nH6Dj_LMVue9-J0vcmd21FYd6oQcR8_/view?usp=sharing",
      // recordingLink: "https://mediaspace.illinois.edu/media/t/1_p0n2vref",
    },
    {
      course: "ECE 342",
      // time: "TBD",
      // location: "TBD",
      location: rooms[2],
      time: "10/18, " + timeslots["B"],
      slidesLink: "https://docs.google.com/presentation/d/1daUoQMPJCXqhiKagqnTmwE6aI6CznFYM/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_aaqw52mz",
      scribblesLink: "https://drive.google.com/file/d/1OKod_413qprQASO-WtuvD1RhDY_amA7K/view?usp=sharing",

     }
//     {
//       course: "ECE 350",
//       time: "10/14, 3:00-5:30PM",
//       location: "ECEB 3015",
//       slidesLink:
//         "https://docs.google.com/presentation/d/1l6_uKIay8u91N4YVJg_nCMIETB0GxrmWy0NC9qB9DGY/edit?usp=sharing",
//     },
    //{
      // course: "CS 374A",
      // time: "TBA",
      // location: "TBD",
    //   time: "11/10, 12:30-2:30PM",
    //   location: "ECEB 1002",
    //   slidesLink: "https://drive.google.com/file/d/1CO_oQbFAQm0uaQp5HjGQrGlelswYrJjv/view?usp=sharing",
    //   scribblesLink: "https://academic.acm.illinois.edu/assets/cs374a/fa24/mt2/pdf/ACM_CS_374A_MT2_Review_scribs.pdf",
    //   recordingLink: "https://illinois.zoom.us/rec/play/WwI4uNbV2ani_i0HmU8Cq1Zk--vUbC69bOEZJoR9gSlGGSzUyJZH-iKlDBDPEP4jo8jn60tlTyamQaNS.fULatEDspSRgc1is?canPlayFromShare=true&from=share_recording_detail&continueMode=true&componentName=rec-play&originRequestUrl=https%3A%2F%2Fillinois.zoom.us%2Frec%2Fshare%2FUZUP0dE9Z6wQVWfOtuJE_Xc9CJHQtVCtYapznfgiBUM2W1aKu7dv847jr06fhmE.rGu5fHCAVGk0Hbwh",
     //},
    // {
    //   course: "ECE 374B",
    //   time: "TBD",
    //   location: "TBD",
    //   // time: "Cancelled",
    //   // location: "Cancelled",
    //   //slidesLink: "https://drive.google.com/file/d/1gykQmYi_uJGwR_RskRaAdOHAoyPfzJ8m/view?usp=sharing",
    //   // time: "11/03, 12:30-2:30PM",
    //   // location: "ECEB 1002",
    //   // slidesLink: "https://drive.google.com/file/d/1HLcP5ff9SwwOEbzDbIeyF2Ep0XiGk96l/view?usp=sharing",     
    //   // scribblesLink: "https://drive.google.com/file/d/1h5CEVdjpaCNrD9B-wGt7sBmfUMS4JEZt/view?usp=sharing",
    // },
   // {
   //    course: "ECE 408",
   //    time: "TBA",
   //    location: "TBD",
   //    time: "10/13, 3:00-5:00PM",
   //    location: "ECEB 1002",
   //    slidesLink: "https://drive.google.com/file/d/1MxDHuwNoxpKh1uKjRigo43SlPPdGwJm0/view?usp=drive_link",
   //  },
    // {
    //   course: "ECE 411",
    //   time: "Hosted By Class",
    //   location: "Hosted By Class",
    //   // slidesLink: "https://docs.google.com/presentation/d/1RxGG7Xf054iLV-8icGPAlUTB2qeHHKJSVdlnov44-80/edit?usp=sharing",
    //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_fxytfy22",
    // },
    // {
    //   course: "ECE/CS 438",
    //   time: "TBD",
    //   location: "TBD",
    //   // time: "10/26, 12:30-2:30PM",
    //   // location: "ECEB 1013",
    //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_zr2finr9",
    //   // scribblesLink: "https://academic.acm.illinois.edu/assets/cs438/fa24/mt1/pdf/ACM_438_MT1_Review_scribbles.pdf",
    //   // slidesLink: "https://drive.google.com/file/d/1RqSnWJsyhM_CvzVChLeQ3l6vumhbuaii/view?usp=drive_link",

    // },
    // {
    //   course: "ECE 486",
    //   location: "Old Recording Provided",
    //   time: "Cancelled",
    //   // time: "11/2, " + timeslots["B"],
    //   // location: "ECEB 1015",
    //   slidesLink: "https://docs.google.com/presentation/d/1RXlJamyLpHWCEZW_JJlXFCPK0sUaN5Uc/edit?usp=sharing&ouid=114909937515227017827&rtpof=true&sd=true",
    //   // time: "10/13, 12:30-2:30PM",
    //   // location: "ECEB 1002",
    //   // slidesLink: "https://docs.google.com/presentation/d/1RxGG7Xf054iLV-8icGPAlUTB2qeHHKJSVdlnov44-80/edit?usp=sharing",
    //   recordingLink: "https://mediaspace.illinois.edu/media/t/1_13v27142",
    // },
    
    
  ],

// Midterm 3 review sessions

  3: [
    {
      course: "ECE 110",
      // time: "TBD",
      // location: "TBD",
      location: rooms[1],
      time: "11/14, " + timeslots["A"],
      slidesLink: "https://docs.google.com/presentation/d/1LyNt1byVaoWe_Uh_SJQJS7q0uVbgylZ6/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink:'https://mediaspace.illinois.edu/media/t/1_3uvgmvpu',
      scribblesLink: "https://drive.google.com/file/d/1eflWSxO7jO6GI9XIuQxeC1b2n87nN5O2/view?usp=sharing"

    },
    // {
    //   course: "ECE 120 (Exam 1)",
    //   // time: "TBD",
    //   // location: "TBD",
    //   location: rooms[1],
    //   time: "11/14, " + timeslots["B"],
    //   // time: "11/17, 12:30-2:30PM",
    //   // location: "ECEB 1002",
    //   // slidesLink: "https://drive.google.com/file/d/1rdAxtXYECrMvSjg2tFp8MeFjwqz3TEMB/view?usp=sharing",
    //   // recordingLink:'https://mediaspace.illinois.edu/media/t/1_6v0vk499',
    //   // worksheetLink: "https://drive.google.com/file/d/14BRfL6vqx8xYCb8LhseqFqLdu4gAknNV/view?usp=drive_link",
    //   // keyLink: "https://drive.google.com/file/d/1zd-pW1A2F6JVx2rfQK_uzj_TP4o1BXBX/view?usp=drive_link"
    // },
    {
      course: "ECE 210",
      // time: "TBD",
      // location: "TBD",
      time: "11/15, " + timeslots["A"],
      location: rooms[2],
      slidesLink: "https://docs.google.com/presentation/d/12FNJHQ79X4rcNcqPcAQQ08pA9V6RKJfe/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: 'https://mediaspace.illinois.edu/media/t/1_8v48y9oy',
      scribblesLink: "https://drive.google.com/file/d/1gGhpDmEG1bpxLiAZ_6ohq6mgo1etj5kM/view?usp=sharing"
    },
    {
      course: "ECE 329",
      // time: "TBD",
      // location: "TBD",
      // time: "11/14, " + timeslots["A"],
      time: "11/14, 1:00 - 3:00PM",
      location: rooms[2],
      slidesLink: "https://docs.google.com/presentation/d/1YQAgOLYy2yOSX2IN0JOClO-VFoxI6yN5/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_hdn99l1t",
      scribblesLink: "https://drive.google.com/file/d/1LVI-dAbDWXMO85FbLvdsyFii-VwRycmn/view?usp=sharing"
    },
    {
      course: "ECE 340 (Exam 2)",
      // time: "TBD",
      // location: "TBD",
      time: "11/15, " + timeslots["A"],
      location: rooms[1],
      slidesLink: "https://docs.google.com/presentation/d/16KmkLnP2_I4o7z4mVP2_t_FsfuZVe1FY/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      scribblesLink: "https://drive.google.com/file/d/1SOxURFcfT-WGR5Lu2nnEKVUedIJacnzV/view?usp=sharing",
      recordingLink: "https://mediaspace.illinois.edu/media/t/1_ixctlyce",
    },
    {
      course: "ECE 342",
      // time: "TBD",
      // location: "TBD",
      time: "11/15, " + timeslots["B"],
      location: rooms[1],
      slidesLink: "https://docs.google.com/presentation/d/134prOQ1FJWk5uMk-5NK877EpJih72a0e/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
      recordingLink: 'https://mediaspace.illinois.edu/media/t/1_m2fuff04',
      scribblesLink: "https://drive.google.com/file/d/1TTQ6mxHIXpnEV9cFIP53TXlI6wiSzBp3/view?usp=sharing"

    }
    // {
    //   course: "ECE 374B",
    //   time: "TBD",
    //   location: "TBD",
    //   // time: "Hosted By Class",
    //   // location: "Hosted By Class",
    //   // time: "12/01, 12:30-2:30PM",
    //   // location: "ECEB 2015",
    //   // slidesLink: "https://drive.google.com/file/d/1_dTPpDR2eOytHFa51vF1SjfGXnnsEJPJ/view?usp=sharing",
    //   // scribblesLink: "https://drive.google.com/file/d/1D7IKMFqFiCZmyWV34G1UxsfJEDJyoL7y/view?usp=sharing",
    //   // recordingLink: "https://illinois.zoom.us/rec/play/S2OQDukkNTBpsAu1q4dRo83699qoD6qXViLV5z-Ss9jF92tQry_Us0utAk_NfF4lUwqkOoiYp6ywbwbQ.C11YOjGW16Plgrkc?canPlayFromShare=true&from=share_recording_detail&continueMode=true&componentName=rec-play&originRequestUrl=https%3A%2F%2Fillinois.zoom.us%2Frec%2Fshare%2FPMgoORxPdbLfn8-_kd6vhb8Y0Ls6oUgtWgXnMNGWoc8EbMparW_bRFGyaocqgga0.0isgU01snlleT6bi",
    // }
  ],
 };

// When the UI should rollover stop showing the given review session
// All Midterms show up on the website, this sets priority of what shows up on the page
// Remember that months are zero indexed but days are not.
export const until: Record<1 | 2 | 3, Date> = {
  1: new Date(2026, 9 , 11), // ends 2/4 or 10/16
  2: new Date(2026, 10, 9), // ends 11/10 or 3/11
  3: new Date(2026, 11, 1), // Date(1) makes sure this will never be default bc it occured in the past
};

// export const until: Record<1 | 2 | 3, string> = {
//   1: "2026-03-04",
//   2: "2026-04-11",
//   3: "2026-06-06",
// };

// // then at runtime:
// const untilDates: Record<1 | 2 | 3, Date> = {
//   1: new Date(until[1]),
//   2: new Date(until[2]),
//   3: new Date(until[3]),
// };

// Final review sessions

 export const crammingCarnival: ReviewSession[] = [
  {
    course: "ECE 110",
    // time: "TBD",
    // location: "TBD",
    time: "12/13, " + timeslots["A"],
    location: rooms[1],
    // slidesLink: "https://docs.google.com/presentation/d/12ePwpG-iZyu1bXUUp5nW-W9eLaZJoUYV/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    // scribblesLink: "https://drive.google.com/file/d/1BJ_ET5n9F4DAHVfbnsNwDxZRJyCc-Le_/view?usp=sharing",
    // worksheetLink: "https://drive.google.com/file/d/1-E-r9PLQvbZEazMQuViKRUdJHzMyc9sw/view?usp=sharing",
    // keyLink: "https://drive.google.com/file/d/1fEjNmGThvBhsL99cfytRuHSnwKicNovV/view?usp=sharing",
    // recordingLink: "https://mediaspace.illinois.edu/media/t/1_9g5jx8y4"
  },
  // {
  //   course: "ECE 120",
  //   time: "TBD",
  //   location: "TBD",
  //   // time: "Hosted by Class",
  //   // location: "Hosted by Class",
  // },
  {
    course: "ECE 210",
    // time: "TBD",
    // location: "TBD",
    time: "12/13, " + timeslots["B"],
    location: rooms[1],
    // slidesLink: "https://docs.google.com/presentation/d/1VLyfL_a3Za7NB0BosJwT5YmSOt72gop9/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    // scribblesLink: "https://drive.google.com/file/d/1x9eKae9QM2MSUeenmTzMxGNPfPoT4JWl/view?usp=sharing",  
    // worksheetLink: "https://drive.google.com/file/d/1LD-1QF4u02HLjbKBYQAcqPLEFOwXBTZf/view?usp=sharing",
    // keyLink: "https://drive.google.com/file/d/1wK_P-skyrFCeJT3Q5N4BwAenx4zUBB2Z/view?usp=sharing",
    // recordingLink: "https://mediaspace.illinois.edu/media/t/1_as7y7ztf"
  },
  {
    course: "ECE 220",
    // time: "TBD",
    // location: "TBD",
    time: "12/13, " + timeslots["A"],
    location: rooms[2],
    // slidesLink: "https://docs.google.com/presentation/d/1mUBpwM_a9jPA7rjQSJmpJXZHr7GNLxq1/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    // worksheetLink: "https://drive.google.com/file/d/1shgo5BpuZjQacqSWgqAlP_rCBhiTC_yC/view?usp=sharing",
    // keyLink: "https://drive.google.com/file/d/1sKfHZGtq3KN27EfCH9rI0i0-EqXMANtd/view?usp=sharing",
    // recordingLink: "https://illinois.zoom.us/rec/play/2QktmJq37nYiu0AH3xQhMwy_-sRcQ8vbi_dnwvNW6Vl67pK6N3uZz4Fk_1qvwlLm817_TVkZGyw4IB-j.dhS4MUdI7KHkrHtK?eagerLoadZvaPages=sidemenu.billing.plan_management&accessLevel=meeting&canPlayFromShare=true&from=share_recording_detail&continueMode=true&oldStyle=true&componentName=rec-play&originRequestUrl=https%3A%2F%2Fillinois.zoom.us%2Frec%2Fshare%2FYVSQlaHH9ntrMp9vJxFvVW6-iYw6eS3EdS1x9dXVRe16db552_jOeloNyi77TRXJ.tJ5UstOJdm24olGH"
  },
  {
    course: "ECE 310",
    // time: "TBD",
    // location: "TBD",
    time: "12/13, " + timeslots["B"],
    location: rooms[2],
    // slidesLink: "https://docs.google.com/presentation/d/1YC9jrht9hM2bMv_qCHs8U7hOrQ75zBQB/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    // worksheetLink: "https://drive.google.com/file/d/1SdsYo0goyFEC_SlkCOJkUMvcDczbvhCN/view?usp=sharing",
    // keyLink: "https://drive.google.com/file/d/19puqsM3ylrPCBhkYp2IhUeRGc_YubnqF/view?usp=sharing",
    // recordingLink: "https://mediaspace.illinois.edu/media/t/1_ebo32whz"
  },
  { 
    course: "ECE 313",
    // time: "TBD",
    // location: "TBD",
    time: "12/10, " + timeslots["A"],
    location: rooms[1],
    slidesLink: "https://docs.google.com/presentation/d/1bo8bFXbbv30zet_VfbXrr5-X-K6q3nx1/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    scribblesLink: "https://drive.google.com/file/d/1y501hqoegt_HRrx6vpeTuSiXcR0ZvYYC/view?usp=sharing",
    // keyLink: "https://drive.google.com/file/d/1QzVROQYCScq4iViyzFV04EmFAuwG1-SU/view?usp=sharing",
    // worksheetLink: "https://drive.google.com/file/d/1xTY4le91bkBRWV7LFNYT1AjVmUnCTytD/view?usp=sharing",
    recordingLink: "https://mediaspace.illinois.edu/media/t/1_w1p0tvbv",
  },
  {
    course: "ECE 329",
    // time: "TBD",
    // location: "TBD",
    time: "12/12, " + timeslots["B"],
    location: rooms[1],
    slidesLink: "https://docs.google.com/presentation/d/1nrtKEFwBPjhpfjUEEPejwtauuYUpA_sH/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    scribblesLink: "https://drive.google.com/file/d/1USq6vHpmJ93xmNtlpG3o9TORXxNPrKq6/view?usp=sharing",
    worksheetLink: "https://drive.google.com/file/d/16v5xZSu7Gl35qUxgwXZFvZC9D0vsJcBo/view?usp=sharing",
    keyLink: "https://drive.google.com/file/d/1GkTjW6vzL9BjKFUmUn7t7nlo7w1KoUBS/view?usp=sharing",
    // recordingLink: "https://mediaspace.illinois.edu/media/t/1_9jlzhkww"
  },
  {
    course: "ECE 330",
    // time: "TBD",
    // location: "TBD",
    time: "12/12, " + timeslots["A"],
    location: rooms[2],
    slidesLink: "https://docs.google.com/presentation/d/1Jc4j8TkrgTpx9cZBq2k_PgENoIlfGSWP/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    //worksheetLink: "https://drive.google.com/file/d/1GOT2VcWSKMvXFhG1AL9UklDDGj4mxlDK/view?usp=sharing",
    // keyLink: "https://drive.google.com/file/d/15zUDVNwS9xllTCr4S5nqQGXhQxL4Dvin/view?usp=sharing",
    scribblesLink: "https://drive.google.com/file/d/1DAhKbyHIyo2P5GVGb0blv3_TG6fY4vN6/view?usp=sharing",
    recordingLink: "https://mediaspace.illinois.edu/media/t/1_r6gm1g1p"
  },
  {
    course: "ECE 340",
    // time: "TBD",
    // location: "TBD",
    time: "12/10, " + timeslots["B"],
    location: rooms[1],
    slidesLink: "https://docs.google.com/presentation/d/12SoLcya143x_Y1W_wf9Z8ilPqzHQyW26/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    scribblesLink: "https://drive.google.com/file/d/17l2iGIyggiIjet4ADCM8FgZ6KJoO8aJM/view?usp=sharing",
    // worksheetLink: "https://drive.google.com/file/d/1rIH525Xakr1k7IbjlBj76D0eJ8Fdf8pS/view?usp=drive_link",
    // keyLink: "https://drive.google.com/file/d/1vTX3C6JHfh1NDaruQ4NC4uLtEMW_M0nN/view?usp=drive_link",
    recordingLink: "https://mediaspace.illinois.edu/media/t/1_zfwk3u90",
  },
  {
    course: "ECE 342",
    // time: "TBD",
    // location: "TBD",
    time: "12/12, " + timeslots["B"],
    location: rooms[2],
    slidesLink: "https://docs.google.com/presentation/d/1iCSgmaAaJAMmcuo5si1l2HvQj9Y66XiF/edit?usp=sharing&ouid=110352225493747190043&rtpof=true&sd=true",
    scribblesLink: "https://drive.google.com/file/d/1ArZ_lxkIetIWe3T0Gd8sAAtEeNneigJJ/view?usp=sharing",
    // worksheetLink: "https://drive.google.com/file/d/1VvARW7eWCNgjC6CjvL86clXYVa-y3YEr/view?usp=sharing",
    // keyLink: "https://drive.google.com/file/d/1iXXsDVItfZ_0tNRYXD3yvRFy0peT30aN/view?usp=sharing",
    recordingLink: "https://mediaspace.illinois.edu/media/t/1_9v7f6cxd",
  },
  // {
  //   course: "CS 374A",
  //   time: "TBD",
  //   location: "TBD",
  //   // time: "12/7 11:00 AM-4:00PM",
  //   // location: "Animal Science Lab 150",
  //   // slidesLink: "https://drive.google.com/file/d/1Tos8twDP5gnMk8U4yax8GueQj4LWp-PS/view?usp=sharing",
  //   // scribblesLink: "https://drive.google.com/file/d/18Uwr68m5CE508KSkiBxOxoCG_xXu67Jb/view?usp=sharing",
  //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_00if4pfj"
  // },
  // {
  //   course: "ECE 374B",
  //   time: "TBA",
  //   location: "TBA",
  //   // time: "12/12 12:30 PM-2:30PM",
  //   // location: "ECEB 1002",
  //   // slidesLink: "https://drive.google.com/file/d/1TaL-vqXHCG6IpHNN9OoWXoVQgni4ZUwa/view?usp=sharing",
  //   // worksheetLink: "https://drive.google.com/file/d/1qIinNE6Q0rymSBXUanQyrIiPqwKrPJwP/view?usp=drive_link",
  //   // keyLink:"https://drive.google.com/file/d/14zwwT3PSziCpx5rNDhQfhXX4Dp4RP-vg/view?usp=drive_link",
  //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_zec18y08"
  // },
  // {
  //   course: "ECE 408",
  //   time: "TBD",
  //     location: "TBD",
  //   // time: "12/8 3:00 PM-5:00PM",
  //   // location: "ECEB 1002",
  //   // recordingLink: "https://illinois.zoom.us/rec/play/U3FRcuGJ56GdDPg8kqmS9ZRJWqLQF6XT40pN0f7dbE8jzm9qswyVZZzKpURl4jKN3DiCa2YeX2gkR9B1.2TR1ye2klAlMNVu8?canPlayFromShare=true&from=share_recording_detail&continueMode=true&componentName=rec-play&originRequestUrl=https%3A%2F%2Fillinois.zoom.us%2Frec%2Fshare%2FtnwpmqmAAYd94e3Ii-t84XPOzyhvENZk8vTpTB_kouI0F5299hMTi4VFxGKP1eVe.hkkVTX9jnvpgbYza",
  //   // slidesLink: "https://drive.google.com/file/d/1jjEE2Es-zuGlNMqPKjx8U39fXY04r8bQ/view?usp=sharing",
  // },
  // {
  //   course: "ECE 411",
  //   time: "TBA",
  //   location: "TBA",
  //   // time: "12/12 3:00 PM-5:00PM",
  //   // location: "ECEB 1015",
  //   // slidesLink: "https://docs.google.com/presentation/d/1hufZ1TkNh5-pCpomnqoyTUlR5l6numqttVo6y0YjE8g/edit?usp=sharing",
  //   // recordingLink: "https://mediaspace.illinois.edu/media/t/1_db54f4dn"
  // },
  // {
  //   course: "ECE 438",
  //   time: "TBA",
  //   location: "TBA",
  //   // time: "12/12 10:00 AM-12:00PM",
  //   // location: "ECEB 2015",
  //   // slidesLink: "https://drive.google.com/file/d/1vHP4RXQOmSrKMb-2n_jlpjCBqemXYqSE/view?usp=sharing",
  //   // recordingLink: "https://illinois.zoom.us/rec/play/0YPh752nLtKieMmbkTEVdCyW9zkD8KtF9Ca2t24UzY7q_VBCnpY6aJ4ch6v0NcEJcaw5qHzS5XSM1wiA.u3IO2AmjGFkFjsEp?canPlayFromShare=true&from=share_recording_detail&startTime=1734019499000&componentName=rec-play&originRequestUrl=https%3A%2F%2Fillinois.zoom.us%2Frec%2Fshare%2FyzGwIbe_lUIejcwGGjNAQeGQNUTIL5RlMPtCW0kfoU7ilLUT7YrMTgI7Ukxk9YEO.XSNDMfT7HYlkImHN%3FstartTime%3D1734019499000"
  // },
 ];
